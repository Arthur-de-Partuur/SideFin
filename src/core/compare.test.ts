import { describe, expect, it } from 'vitest';
import { baseline } from './fixtures/baseline';
import type { PresetFile } from './presets';
import { sinceMarks, versionsBetween } from './since';
import { buildRows, columnsFor, compareFamily, oddOnes, printerFamilies, type Row } from './table';
import type { Baseline } from './types';

const file = (kind: PresetFile['kind'], json: PresetFile['json']): PresetFile => ({ kind, path: `${kind}/${json.name}.json`, json });
const cond = (n: string) => `printer_notes=~/.*MODEL_ME.*/ and nozzle_diameter[0]==${n}`;
const presets: PresetFile[] = [
  file('printer', { name: 'Me 0.40 nozzle', inherits: 'Acme 300 0.4 nozzle', printer_notes: 'MODEL_ME' }),
  file('printer', { name: 'Me 0.60 nozzle', inherits: 'Acme 300 0.4 nozzle', printer_notes: 'MODEL_ME', nozzle_diameter: ['0.6'] }),
  file('process', { name: 'Fine @Me 0.40', inherits: '0.20mm Standard @Acme', compatible_printers_condition: cond('0.4'), layer_height: '0.12' }),
  file('process', { name: 'Fine @Me 0.60', inherits: '0.20mm Standard @Acme', compatible_printers_condition: cond('0.6'), layer_height: '0.16' }),
  file('process', { name: 'Draft @Me 0.40', inherits: '0.20mm Standard @Acme', compatible_printers_condition: cond('0.4'), layer_height: '0.28' }),
  file('process', { name: 'Strong @Me 0.40', inherits: '0.20mm Standard @Acme', compatible_printers_condition: cond('0.4'), layer_height: '0.28', wall_loops: '5' }),
];
const [me] = printerFamilies(baseline, presets);

describe('compare mode', () => {
  it('puts the ticked presets side by side for one nozzle', () => {
    const { family, missing } = compareFamily(presets, 'process', me, '0.4', ['Fine @Me', 'Draft @Me', 'Strong @Me']);
    expect(family.name).toBe('Compare 3 process presets · 0.40 nozzle');
    expect(family.members.map((m) => [m.label, m.file.json.name])).toEqual([
      ['Fine @Me', 'Fine @Me 0.40'],
      ['Draft @Me', 'Draft @Me 0.40'],
      ['Strong @Me', 'Strong @Me 0.40'],
    ]);
    expect(missing).toEqual([]);
  });

  it('lists the ticked presets that have no preset for the nozzle', () => {
    const { family, missing } = compareFamily(presets, 'process', me, '0.6', ['Fine @Me', 'Draft @Me']);
    expect(family.members.map((m) => m.file.json.name)).toEqual(['Fine @Me 0.60']);
    expect(missing).toEqual(['Draft @Me']);
  });

  it('can take each preset at its own nozzle', () => {
    const { family, nozzles } = compareFamily(presets, 'process', me, '0.4', ['Fine @Me', 'Draft @Me'], { 'Fine @Me': '0.6' });
    expect(family.name).toBe('Compare 2 process presets');
    expect(family.members.map((m) => [m.file.json.name, m.nozzle])).toEqual([
      ['Fine @Me 0.60', '0.6'],
      ['Draft @Me 0.40', '0.4'],
    ]);
    expect(nozzles['Fine @Me']).toEqual(['0.4', '0.6']);
  });

  it('marks the one value that differs from the others', () => {
    const { family } = compareFamily(presets, 'process', me, '0.4', ['Fine @Me', 'Draft @Me', 'Strong @Me']);
    const { columns, dflt } = columnsFor(baseline, family, presets, me);
    const rows = buildRows(baseline, 'process', columns, dflt);
    const row = (k: string) => rows.find((r) => r.key === k) as Row;
    expect(oddOnes(row('layer_height'))).toEqual([true, false, false]);
    expect(oddOnes(row('wall_loops'))).toEqual([false, false, true]);
    expect(oddOnes(row('bridge_density'))).toEqual([false, false, false]);
  });
});

describe('what changed since the version you come from', () => {
  // Three made-up versions: a new setting in 9.9.10, a default change in 9.9.11.
  const v = (orcaVersion: string, patch: (b: Baseline) => void): Baseline => {
    const b: Baseline = JSON.parse(JSON.stringify(baseline));
    b.orcaVersion = orcaVersion;
    patch(b);
    return b;
  };
  const b1 = v('9.9.9', () => undefined);
  const b2 = v('9.9.10', (b) => {
    b.settings.top_layers = { key: 'top_layers', type: 'coInt', mode: 'simple', default: '4' };
    b.presetKeys.process.push('top_layers');
  });
  const b3 = v('9.9.11', (b) => {
    b.settings.top_layers = b2.settings.top_layers;
    b.presetKeys.process.push('top_layers');
    (b.profiles.process['Acme/0.20mm Standard @Acme'] as Record<string, unknown>).wall_loops = '4';
  });

  it('labels new settings and changed defaults with the version', () => {
    const { family } = compareFamily(presets, 'process', me, '0.4', ['Fine @Me']);
    const marks = sinceMarks([b1, b2, b3], family, presets, 'Me');
    expect(marks.top_layers).toEqual({ newIn: '9.9.10' });
    expect(marks.wall_loops).toEqual({ changedIn: '9.9.11', was: '2' });
    expect(marks.layer_height).toBeUndefined();
    expect(sinceMarks([b3], family, presets, 'Me')).toEqual({});
  });

  it('lists the versions in between, oldest first', () => {
    expect(versionsBetween(['2.5.5', '2.5.4', '2.5.3', '2.5.2', '2.4.2'], '2.5.2', '2.5.5')).toEqual(['2.5.2', '2.5.3', '2.5.4', '2.5.5']);
  });
});
