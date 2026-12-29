// What changed in Orca since the version you come from, per setting (G5).
// Shown as labels in the table: "new in 2.5.5", "default changed in 2.5.4".

import type { PresetFile } from './presets';
import { sameValue } from './resolve';
import { columnsFor, printerFamilies, type Family } from './table';
import type { Baseline, OrcaValue } from './types';

export interface SinceMark {
  /** The setting first appears in this Orca version. */
  newIn?: string;
  /** The default (printer maker's profile or Orca's built-in) last changed in this version. */
  changedIn?: string;
  /** The default in the version you come from. */
  was?: OrcaValue;
}

/**
 * For one view (a family of columns), each setting's change between the
 * version you come from and the version chosen now. history holds the
 * defaults of every version in between, oldest (the one you come from) first
 * and the chosen version last.
 */
export function sinceMarks(history: Baseline[], family: Family, presets: PresetFile[], printerName?: string): Record<string, SinceMark> {
  if (history.length < 2) return {};
  const dflts = history.map((b) => {
    const all = printerFamilies(b, presets);
    const p = all.find((x) => x.name === printerName) ?? all[0];
    return columnsFor(b, family, presets, p).dflt?.resolved.values;
  });
  const last = history[history.length - 1];
  const out: Record<string, SinceMark> = {};
  for (const key of Object.keys(last.settings)) {
    const mark: SinceMark = {};
    const first = history.findIndex((b) => key in b.settings);
    if (first > 0) mark.newIn = history[first].orcaVersion;
    else if (first === 0) {
      for (let i = 1; i < history.length; i++) {
        const a = dflts[i - 1]?.[key];
        const b = dflts[i]?.[key];
        if (a && b && !sameValue(a.value, b.value)) mark.changedIn = history[i].orcaVersion;
      }
      if (mark.changedIn) {
        const was = dflts[0]?.[key]?.value;
        const now = dflts[dflts.length - 1]?.[key]?.value;
        // Changed and changed back: nothing to show.
        if (sameValue(was, now)) delete mark.changedIn;
        else mark.was = was;
      }
    }
    if (mark.newIn || mark.changedIn) out[key] = mark;
  }
  return out;
}

/** The versions from the one you come from up to the chosen one, oldest first. */
export function versionsBetween(versions: string[], from: string, to: string): string[] {
  const n = (v: string) => v.split('.').map(Number);
  const cmp = (a: string, b: string) => {
    const x = n(a);
    const y = n(b);
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
    return 0;
  };
  return versions.filter((v) => cmp(v, from) >= 0 && cmp(v, to) <= 0).sort(cmp);
}
