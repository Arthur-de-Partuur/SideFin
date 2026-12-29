// Builds what the viewer shows for one preset family: a column per nozzle, a
// column with the printer maker's default, and a row per setting in Orca's order.

import { familyOf, isCompatible, nozzleOf, type PresetFile } from './presets';
import { findSystemProfile, forVariant, resolvePreset, sameValue, type ResolvedPreset, type ResolvedValue } from './resolve';
import { warningFor, type Warning } from './warnings';
import type { Baseline, OrcaValue, PresetKind, ProfileJson, SettingDef, SettingMode } from './types';

export interface PrinterEntry {
  file: PresetFile;
  nozzle?: string;
  resolved: ResolvedPreset;
}

export interface PrinterFamily {
  name: string;
  printers: PrinterEntry[];
}

export interface Family {
  kind: PresetKind;
  name: string;
  members: { nozzle?: string; file: PresetFile; label?: string }[];
}

export interface Column {
  label: string;
  nozzle?: string;
  name: string;
  resolved: ResolvedPreset;
  /** The values before picking the printer's extruder variant, and which variant that is. */
  full?: ResolvedPreset;
  variantIndex?: number;
  /** The user preset file this column shows. */
  file?: PresetFile;
}

export interface Cell extends ResolvedValue {
  /** Differs from the printer maker's default. */
  differs: boolean;
  /** Why the value looks odd, if it does and you have not marked it as explained. */
  warning?: Warning;
  /** You marked this value as explained, so its warning is not shown. */
  explained?: boolean;
}

export interface Row {
  key: string;
  def?: SettingDef;
  page: string;
  group: string;
  cells: Cell[];
  dflt?: ResolvedValue;
  /** The nozzle columns do not all have the same value. */
  nozzlesDiffer: boolean;
}

export type Level = 'simple' | 'advanced' | 'all';

const byNozzle = (a?: string, b?: string) => (a === undefined ? 1 : b === undefined ? -1 : Number(a) - Number(b));

function userMap(presets: PresetFile[], kind: PresetKind): Record<string, ProfileJson> {
  return Object.fromEntries(presets.filter((p) => p.kind === kind).map((p) => [p.json.name, p.json]));
}

/** The user's printers, grouped by name without the nozzle size. */
export function printerFamilies(baseline: Baseline, presets: PresetFile[]): PrinterFamily[] {
  const users = userMap(presets, 'printer');
  const map = new Map<string, PrinterEntry[]>();
  for (const file of presets.filter((p) => p.kind === 'printer')) {
    const resolved = resolvePreset(baseline, 'printer', file.json, users);
    const entry = { file, resolved, nozzle: nozzleOf('printer', file.json, resolved.values.nozzle_diameter?.value) };
    const name = familyOf(file.json.name);
    map.set(name, [...(map.get(name) ?? []), entry]);
  }
  return [...map.entries()]
    .map(([name, printers]) => ({ name, printers: printers.sort((a, b) => byNozzle(a.nozzle, b.nozzle)) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function printerInfo(p: PrinterEntry) {
  const notes = p.resolved.values.printer_notes?.value;
  return { name: p.file.json.name, notes: typeof notes === 'string' ? notes : '', nozzle: p.nozzle, inherits: p.file.json.inherits };
}

/**
 * Filament or process families that fit the chosen printers. For the printer
 * kind it is the printer family itself. Without printers, every preset is listed.
 */
export function families(presets: PresetFile[], kind: PresetKind, printers?: PrinterFamily): Family[] {
  const map = new Map<string, Family['members']>();
  for (const file of presets.filter((p) => p.kind === kind)) {
    if (kind === 'printer' && printers && !printers.printers.some((p) => p.file === file)) continue;
    if (kind !== 'printer' && printers && !printers.printers.some((p) => isCompatible(file.json, printerInfo(p)))) continue;
    const name = familyOf(file.json.name);
    const nozzle = kind === 'printer' ? printers?.printers.find((p) => p.file === file)?.nozzle : nozzleOf(kind, file.json);
    map.set(name, [...(map.get(name) ?? []), { nozzle, file }]);
  }
  return [...map.entries()]
    .map(([name, members]) => ({ kind, name, members: members.sort((a, b) => byNozzle(a.nozzle, b.nozzle)) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The extruder variant Orca uses with a printer, e.g. "Direct Drive Standard". */
function variantOf(printers: PrinterFamily | undefined, nozzle?: string): string | undefined {
  const p = printers?.printers.find((x) => x.nozzle === nozzle) ?? printers?.printers[0];
  const v = p?.resolved.values.printer_extruder_variant?.value;
  return Array.isArray(v) ? v[0] : v;
}

export function nozzleLabel(nozzle?: string): string {
  return nozzle === undefined ? 'All nozzles' : `${Number(nozzle).toFixed(2)} nozzle`;
}

const VARIANT_LIST: Record<PresetKind, string> = {
  process: 'print_extruder_variant',
  filament: 'filament_extruder_variant',
  printer: 'printer_extruder_variant',
};

/** Vendor folder names as people write them. */
const MAKERS: Record<string, string> = { Ratrig: 'RatRig', OrcaFilamentLibrary: 'Orca library' };

/** Header for the default column, e.g. "RatRig default". */
export function defaultLabel(dflt?: Column): string {
  const vendor = dflt?.resolved.chain[0]?.vendor;
  return vendor ? `${MAKERS[vendor] ?? vendor} default` : 'Default';
}

/** One column per member, plus the printer maker's default: the system preset the first member inherits from. */
export function columnsFor(
  baseline: Baseline,
  family: Family,
  presets: PresetFile[],
  printers?: PrinterFamily,
): { columns: Column[]; dflt?: Column; parents: string[] } {
  const users = userMap(presets, family.kind);
  const withVariant = (r: ResolvedPreset, nozzle?: string) => {
    const v = variantOf(printers, nozzle);
    return v ? forVariant(r, baseline, v) : r;
  };
  const columns = family.members.map((m) => {
    const full = resolvePreset(baseline, family.kind, m.file.json, users);
    const v = variantOf(printers, m.nozzle);
    const list = full.values[VARIANT_LIST[family.kind]]?.value;
    const index = v && Array.isArray(list) ? list.indexOf(v) : -1;
    return {
      label: m.label ?? nozzleLabel(m.nozzle),
      nozzle: m.nozzle,
      name: m.file.json.name,
      resolved: withVariant(full, m.nozzle),
      full,
      variantIndex: index >= 0 ? index : undefined,
      file: m.file,
    };
  });
  const parents = [...new Set(columns.map((c) => c.resolved.chain.find((l) => l.origin === 'system')?.name).filter((x): x is string => !!x))];
  let dflt: Column | undefined;
  const first = columns[0]?.resolved.chain.find((l) => l.origin === 'system');
  if (first) {
    const sys = findSystemProfile(baseline, family.kind, first.name, first.vendor);
    if (sys) {
      dflt = {
        label: 'Default',
        nozzle: columns[0].nozzle,
        name: sys.name,
        resolved: withVariant(resolvePreset(baseline, family.kind, sys, {}, 'system'), columns[0].nozzle),
      };
    }
  }
  return { columns, dflt, parents };
}

/** Keys that name the preset itself; they always differ and say nothing. */
const SKIP = /^(inherits|print_settings_id|filament_settings_id|printer_settings_id|version)$/;

/** Whether you marked a value of a preset as explained (deliberate). */
export type IsExplained = (preset: string, key: string, value: OrcaValue | undefined) => boolean;

export function buildRows(baseline: Baseline, kind: PresetKind, columns: Column[], dflt?: Column, isExplained?: IsExplained): Row[] {
  const keys = new Set(baseline.presetKeys[kind]);
  for (const c of columns) for (const k of Object.keys(c.resolved.values)) keys.add(k);
  const rows: (Row & { order: number })[] = [];
  const valueMaps = columns.map((c) => Object.fromEntries(Object.entries(c.resolved.values).map(([k, v]) => [k, v.value])));
  for (const key of keys) {
    if (SKIP.test(key)) continue;
    const def = baseline.settings[key];
    const d = dflt?.resolved.values[key];
    const cells = columns.map((c, i) => {
      const v = c.resolved.values[key] ?? { value: def?.default, from: 'default', origin: 'default' as const, own: false };
      const warning = warningFor(key, def, v.value, d?.value, { nozzle: c.nozzle, values: valueMaps[i] });
      const explained = !!warning && !!isExplained?.(c.name, key, v.value);
      return { ...v, differs: d ? !sameValue(v.value, d.value) : false, ...(warning && !explained ? { warning } : {}), ...(explained ? { explained } : {}) };
    });
    const nozzlesDiffer = cells.some((c) => !sameValue(c.value, cells[0].value));
    const ui = def?.ui && def.ui.tab === kind ? def.ui : undefined;
    rows.push({
      key,
      def,
      page: ui?.page ?? OTHER_PAGE,
      group: ui?.group ?? (def ? 'Stored in the preset, no field in Orca' : 'Not an Orca setting'),
      cells,
      dflt: d,
      nozzlesDiffer,
      order: ui ? ui.order : Number.MAX_SAFE_INTEGER,
    });
  }
  rows.sort((a, b) => a.order - b.order || a.key.localeCompare(b.key));
  return rows.map(({ order: _order, ...r }) => r);
}

const LEVEL_MODES: Record<Level, SettingMode[]> = {
  simple: ['simple'],
  advanced: ['simple', 'advanced'],
  all: ['simple', 'advanced', 'expert', 'develop'],
};

export interface RowFilter {
  level: Level;
  onlyDiffers?: boolean;
  onlyNozzlesDiffer?: boolean;
  onlyWarnings?: boolean;
  search?: string;
}

export function filterRows(rows: Row[], f: RowFilter): Row[] {
  const q = f.search?.trim().toLowerCase();
  return rows.filter((r) => {
    if (f.level !== 'all') {
      if (r.page === OTHER_PAGE) return false;
      if (!r.def || !LEVEL_MODES[f.level].includes(r.def.mode)) return false;
    }
    if (f.onlyDiffers && !r.cells.some((c) => c.differs)) return false;
    if (f.onlyNozzlesDiffer && !r.nozzlesDiffer) return false;
    if (f.onlyWarnings && !r.cells.some((c) => c.warning)) return false;
    if (q) {
      const text = `${r.key} ${r.def?.label ?? ''} ${r.def?.fullLabel ?? ''} ${r.page} ${r.group}`.toLowerCase();
      if (!text.includes(q)) return false;
    }
    return true;
  });
}

export const OTHER_PAGE = 'Not shown in Orca';

/**
 * Pages Orca shows in another place than its source order suggests, applied in turn:
 * the filament's Setting Overrides page comes after Cooling (TabFilament::add_filament_overrides_page),
 * and on the printer tab Motion ability and Notes come after Extruder (as Orca 2.5 shows them).
 */
const PAGE_AFTER: [page: string, after: string][] = [
  ['Setting Overrides', 'Cooling'],
  ['Motion ability', 'Extruder'],
  ['Notes', 'Motion ability'],
];

export interface PageInfo {
  page: string;
  /** Settings on this page after the level filter. */
  rows: number;
  /** Of those, settings where a nozzle differs from the default. */
  differs: number;
  /** Of those, settings with a red warning. */
  warnings: number;
  /** Settings that pass all filters and the search. */
  hits: number;
}

/**
 * Orca's pages in Orca's order (rows come sorted by Orca's position), with
 * counts per page. Settings Orca does not show come last, as "Other".
 */
export function pages(levelRows: Row[], shownRows: Row[]): PageInfo[] {
  const out = new Map<string, PageInfo>();
  for (const r of levelRows) {
    const p = out.get(r.page) ?? { page: r.page, rows: 0, differs: 0, warnings: 0, hits: 0 };
    p.rows++;
    if (r.cells.some((c) => c.differs)) p.differs++;
    if (r.cells.some((c) => c.warning?.level === 'warn')) p.warnings++;
    out.set(r.page, p);
  }
  for (const r of shownRows) {
    const p = out.get(r.page);
    if (p) p.hits++;
  }
  const list = [...out.values()].filter((p) => p.page !== OTHER_PAGE);
  // Pages Orca builds in a separate function and inserts elsewhere.
  for (const [page, after] of PAGE_AFTER) {
    const i = list.findIndex((p) => p.page === page);
    const j = list.findIndex((p) => p.page === after);
    if (i < 0 || j < 0) continue;
    const [moved] = list.splice(i, 1);
    list.splice(list.findIndex((p) => p.page === after) + 1, 0, moved);
  }
  return [...list, ...[...out.values()].filter((p) => p.page === OTHER_PAGE)];
}

/** Number of settings where at least one nozzle differs from the default. */
export function countDiffers(rows: Row[]): number {
  return rows.filter((r) => r.cells.some((c) => c.differs)).length;
}

export interface Shown {
  text: string;
  /** Full text when it was shortened, for a tooltip. */
  full?: string;
  /** The value is not one of the setting's choices: an old value Orca converts or ignores. */
  unknownChoice?: boolean;
  /** Text that needs more than one short line, such as G-code or notes. */
  long?: boolean;
}

/** A value as Orca shows it: choice labels, Yes/No, one value when all extruders agree. */
export function showValue(def: SettingDef | undefined, value: OrcaValue | undefined): Shown {
  if (value === undefined) return { text: '' };
  let items = Array.isArray(value) ? value : [value];
  if (items.length > 1 && items.every((x) => x === items[0])) items = [items[0]];
  let unknownChoice = false;
  const one = (x: string) => {
    if (x === 'nil') return '(printer value)';
    if (def?.type.startsWith('coBool')) return x === '1' ? 'Yes' : x === '0' ? 'No' : x;
    if (def?.enumValues?.length) {
      const i = def.enumValues.indexOf(x);
      if (i < 0) {
        unknownChoice = true;
        return x;
      }
      return def.enumLabels?.[i] || x;
    }
    return x;
  };
  const full = items.map(one).join(' / ');
  const firstLine = full.split('\n')[0];
  const short = firstLine.length > 60 ? `${firstLine.slice(0, 57)}…` : firstLine;
  const text = short !== full && !short.endsWith('…') ? `${short} …` : short;
  return { text: text || (full ? '…' : ''), full: text !== full ? full : undefined, unknownChoice, long: text !== full };
}

/**
 * Where a shown value sits in the stored list, for settings that store one
 * value per extruder variant. Undefined when the value is stored as shown.
 */
export function sliceOf(col: Column, key: string): { full: OrcaValue | undefined; index: number; width: number } | undefined {
  const shown = col.resolved.values[key]?.value;
  const full = col.full?.values[key]?.value;
  if (col.variantIndex === undefined || !Array.isArray(shown) || !Array.isArray(full)) return undefined;
  if (full.length === shown.length || full.length % shown.length !== 0) return undefined;
  return { full, index: col.variantIndex, width: shown.length };
}

/** Number of settings with a warning in at least one nozzle; with a level, only warnings of that level. */
export function countWarnings(rows: Row[], level?: Warning['level']): number {
  return rows.filter((r) => r.cells.some((c) => c.warning && (!level || c.warning.level === level))).length;
}

/**
 * Filament presets grouped by filament type (PLA, PETG, ...) for one nozzle:
 * one column per filament. Presets that fit any nozzle are included.
 */
export function typeFamilies(baseline: Baseline, presets: PresetFile[], printers: PrinterFamily | undefined, nozzle: string | undefined): Family[] {
  const users = userMap(presets, 'filament');
  const map = new Map<string, Family['members']>();
  for (const f of families(presets, 'filament', printers)) {
    const m = f.members.find((x) => x.nozzle === nozzle) ?? f.members.find((x) => x.nozzle === undefined);
    if (!m) continue;
    const t = resolvePreset(baseline, 'filament', m.file.json, users).values.filament_type?.value;
    const type = (Array.isArray(t) ? t[0] : t) || 'Unknown type';
    map.set(type, [...(map.get(type) ?? []), { ...m, label: f.name }]);
  }
  return [...map.entries()]
    .map(([name, members]) => ({ kind: 'filament' as const, name, members: members.sort((a, b) => a.label!.localeCompare(b.label!)) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Most presets SideFin compares side by side in Compare mode. */
export const COMPARE_MAX = 6;

/**
 * Compare mode: the presets you ticked, side by side. Each column is one
 * preset family's member for its nozzle: the nozzle chosen for that column,
 * else the nozzle chosen at the top (or the family's preset for all nozzles).
 * Ticked presets that have no preset for their nozzle are listed apart.
 */
export function compareFamily(
  presets: PresetFile[],
  kind: PresetKind,
  printers: PrinterFamily | undefined,
  nozzle: string | undefined,
  names: string[],
  nozzleFor: Record<string, string> = {},
): { family: Family; missing: string[]; nozzles: Record<string, (string | undefined)[]> } {
  const all = families(presets, kind, printers);
  const members: Family['members'] = [];
  const missing: string[] = [];
  const nozzles: Record<string, (string | undefined)[]> = {};
  const same = (a?: string, b?: string) => a !== undefined && b !== undefined && Number(a) === Number(b);
  for (const name of names.slice(0, COMPARE_MAX)) {
    const f = all.find((x) => x.name === name);
    if (!f) continue;
    nozzles[name] = f.members.map((x) => x.nozzle);
    const want = nozzleFor[name] ?? nozzle;
    const m = f.members.find((x) => same(x.nozzle, want)) ?? f.members.find((x) => x.nozzle === undefined);
    if (m) members.push({ ...m, label: f.name });
    else missing.push(f.name);
  }
  const noun = kind === 'filament' ? 'filaments' : 'process presets';
  const shown = [...new Set(members.map((m) => (m.nozzle === undefined ? undefined : String(Number(m.nozzle)))))];
  const one = shown.length === 1 && shown[0] !== undefined ? ` · ${Number(shown[0]).toFixed(2)} nozzle` : '';
  return { family: { kind, name: `Compare ${members.length} ${noun}${one}`, members }, missing, nozzles };
}

/**
 * The values in a row that differ from what most of the other columns hold:
 * with three or more columns, a value that is not the most common one, when
 * the most common one is held by at least two columns. One index per cell.
 */
export function oddOnes(row: Row): boolean[] {
  const n = row.cells.length;
  if (n < 3 || !row.nozzlesDiffer) return row.cells.map(() => false);
  const groups: { value: OrcaValue | undefined; count: number }[] = [];
  for (const c of row.cells) {
    const g = groups.find((x) => sameValue(x.value, c.value));
    if (g) g.count++;
    else groups.push({ value: c.value, count: 1 });
  }
  const top = Math.max(...groups.map((g) => g.count));
  if (top < 2 || groups.filter((g) => g.count === top).length > 1) return row.cells.map(() => false);
  const most = groups.find((g) => g.count === top)!.value;
  return row.cells.map((c) => !sameValue(c.value, most));
}
