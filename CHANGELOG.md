# Changelog

Goal ids refer to [docs/PURPOSE.md](docs/PURPOSE.md).

## 1.0.0 (2026-12-29)

Step 7: save straight into the Orca data folder (G4). Also Compare, to see any presets side by side with a nozzle per column (G1, G3), labels for what changed since the Orca version you come from (G5), and the Orca 2.5.3, 2.5.4 and 2.5.5 defaults.

### 1.0.0-dev.3 (2026-12-29)

- Compare: each column has its own nozzle choice in its header, so you can put a 0.40 preset next to a 0.60 one, for example to compare speeds, which depend on the printer's motion. The nozzle at the top sets all columns at once; a newly ticked preset starts with it. Saved sets keep the nozzle of each column. With mixed nozzles, settings that follow the nozzle (line widths, layer heights) naturally differ. (G1, G3, Arthur's test remark F1)

### 1.0.0-dev.2 (2026-12-29)

- Compare (Filament and Process tabs, next to By nozzle and By type): tick up to 6 presets in the list and see them side by side for one nozzle, next to the printer maker's default. "Only where they differ" shows just the settings where they are not the same; a blue box marks the one value that differs from the other presets. Click a value to change it, with "Also set this for the other presets shown". Download CSV works as usual. The ticked presets are remembered, and "Save as set…" keeps a named set to tick again in one click (in this browser). (G1, G3, Arthur's request)
- "I come from" (top bar): the Orca version you used before (default: the version before the chosen one). The table labels each setting since then: blue "new in 2.5.5" for a new setting, orange "default changed in 2.5.4 · was 0" where the printer maker's profile or Orca's built-in default changed (hover for the old value), and red "unknown to Orca" as before. Before, "new in" only compared with the version just before. (G5, Arthur's request)
- Below the preset list: since that version, how many settings on this tab are new and how many presets use a default that changed (an orange dot marks those presets), "Show only what changed since …" and a link to What changed in Orca, which now starts from the same version. The filter "Only what changed since …" also shows changed settings that Orca hides at the chosen level. (G5)
- Orca defaults for 2.5.3, 2.5.4 and 2.5.5 (added by the weekly check). From 2.5.2 to 2.5.5: 1 new setting, no built-in defaults changed, no RatRig printer or process profiles changed, 2 RatRig filament profiles changed. (G5)

### 1.0.0-dev.1

- Save replaces Export in Chrome and Edge: it writes the changed presets and `sidefin/sidefin.json` into your Orca data folder. The browser asks once per visit for permission to edit files. Firefox, which cannot write to folders, keeps Export. (G4)
  - The Save dialog starts with "Close Orca first": Orca reads presets only when it starts, and saving in Orca would overwrite SideFin's save.
  - "Make a backup first" (on by default; a red line says what you lose when you turn it off) copies the files as they are on disk to `sidefin/backup/<date time>/`, with a `backup-info.json`.
  - "Keep only the last 10 backups" (remembered); the dialog says how many older backups this removes before you save. Only SideFin's own backup folders are ever removed.
  - SideFin notes each file's time and size when it reads the folder. A file that changed on disk since (for example saved in Orca) is shown with both, and you choose "Skip this file" (default; your changes stay, unsaved) or "Overwrite anyway" (the newer file goes into the backup first).
  - Files are written through a temporary file and swapped in, so a crash cannot leave half a file. After saving, SideFin reads the folder again.
- Backups (top bar): every backup with date and files, and Restore, which backs up the current files first. Restore waits until you have saved or discarded your changes. The zip download of all presets moved into this dialog. (G4)
- SideFin's backup folder is never read as presets.
- Printer tab: the pages now come in Orca's order (Basic information, Machine G-code, Multimaterial, Extruder, Motion ability, Notes). (G1)

- Printer tab: the pages now come in Orca's order (Basic information, Machine G-code, Multimaterial, Extruder, Motion ability, Notes). (G1)

## 0.5.0 (2026-11-26)

Step 5: what an Orca update changes (G5, P5).

- "What changed in Orca" (top bar): pick the Orca version you came from; SideFin compares your presets under both versions, for the chosen printer. (G5)
  - Changed without you touching it: values your presets inherit that are different in the new version. "Pin the old value" keeps printing as before, per row or all at once.
  - Your value is the old default: values your preset sets to what was the default, where the default changed (common in flat presets that copy every value). "Take the new default", per row or all at once. Values you changed in SideFin count as your choice and are left out.
  - New settings in the new version, per tab, with where Orca shows them.
  - Settings the new version no longer knows, per preset (Export can remove them).
- In the table, settings new in this Orca version are marked "new in 2.5.2", and settings Orca does not know are marked "unknown to Orca"; a note says when a preset holds such settings at levels Simple and Advanced. (G5)

## 0.4.1 (2026-11-26)

Orca's pages as tabs and a light/dark switch.

### 0.4.1-dev.2

- Light, System or Dark, top right. System follows the Windows or browser setting; the choice is remembered in this browser. (Arthur's request, as in NegoTrack)

### 0.4.1-dev.1

- Orca's pages as tabs above the table, in Orca's order: for filaments Filament, Cooling, Setting Overrides, Advanced, Multimaterial, Dependencies, Notes; for processes Quality, Strength, Speed, Support, Multimaterial, Others. Each tab shows how many settings differ from the default, and a red "!" for warnings. With a filter or a search on, the tabs show the number of matches instead. The chosen page is remembered per tab. (G1, remark C4)
- Settings Orca stores but does not show get an "Other" tab, at level All.
- Orca's groups (Basic information, Print temperature, ...) can be folded open and closed; SideFin remembers which are closed. (remark C4)

## 0.4.0 (2026-11-26)

Manufacturer advice, calibration log and calibration working (G7, G8 brought forward from step 6). Built up in the dev versions below.

### 0.4.0-dev.3

- Hotend flow tester: SideFin now fills in every field of the tool's form, in the same order and with the same names: also bed margin, direction, travel speed, spacing, dwell, safe Z park and the test configuration (the tool's own defaults, marked as such). (G7, Arthur's request)
- Start and end G-code for the flow tester are made from the printer preset's own start and end G-code, with a Copy button. Nozzle and bed temperatures become the tool's variables, so they follow its first temperature column; the print area (for example X0/Y0/X1/Y1 of RatRig's START_PRINT) is the bed inside the tool's margin; other placeholders get the value in effect from the presets. Placeholders SideFin cannot work out, such as conditions, are left as they are and named, to check by hand. (G7)
- Flow rows and temperature columns now fit on the bed: when the rows at 2 mm³/s steps would not fit, the step grows. Before, a 300 mm bed could get 9 rows where 6 fit. (G7)

### 0.4.0-dev.2 (2026-11-24)

Calibration working, brought forward from step 6 (G7, remark C3):

- "Calibrate" for each test and nozzle in the Calibration panel. Pick a method: Orca's own test, Ellis' PA tool, Ellis' extrusion multiplier cubes, or the hotend flow tester. SideFin shows the steps, a link to the tool, and the values to type in, taken from your presets (bed size, temperatures, fan, retraction, and a range around the value now). The method you used last is picked first.
- Enter the result (for max flow, also the nozzle temperature), the date, and a note. Saving adds it to the calibration log with your hardware now, and can set it in the preset for that nozzle. One Undo takes both back.
- Extrusion multiplier (flow ratio) is a third test, after pressure advance. For Orca's flow ratio test you can enter the block modifier, and SideFin works out the ratio.

- Calibration is shown more calmly (remarks C1, C2): the "Due for calibration" list is gone; each filament shows a small grey "N to calibrate", the details stay in its Calibration panel, and a filter shows only filaments to calibrate. (G7)
- "Value is OK" in the Calibration panel logs the value in the preset now as good, so that test is no longer due. (G7)
- A link to the filament's brand and material on 3D Filament Profiles, next to "Find the data sheet". Its values are entered by users, and pages often link to the maker's site. SideFin only links to it: the site's terms do not allow copying its data into other tools. (G7, Arthur's suggestion)

### 0.4.0-dev.1 (2026-11-24)

- SideFin keeps its own file in your Orca data folder: `sidefin/sidefin.json`, next to `user`. It holds what Orca has no place for: the filament maker's advice, the calibration log and the printer's hardware now. Orca's cache cleanup leaves it alone. It is exported with the presets. (G7, decision S1)
- Filament tab: a "Manufacturer" line above the table and a "Manufacturer" column with the maker's advised values (temperatures, fan, max volumetric speed, density), the product name, a link to the data sheet and other advice such as drying. Click to add or change it. "Find the data sheet" opens a web search. (G2, G7, decision S2)
- Calibration panel per filament: pressure advance and max volumetric speed for each nozzle, with the value in the preset now and the date of the last test from the log. Tests done on other hardware are marked. Running and logging tests comes in 0.6. (G7, decision S3)
- "Due for calibration" in the side bar: filaments and nozzles with no test yet, or a test on other hardware. Click one to open it. (G7)
- Undo and Discard also cover the advice, log and hardware.

## 0.3.0 (2026-11-24)

- Click a value of your preset to change it: a number field, yes/no, a list of choices or a text box for G-code. Each change can be undone, and "Back to inherited" removes the preset's own value. (G4)
- A value of the wrong type or outside Orca's own limits is refused, with the reason. (G4)
- Settings with one value per extruder type (Orca 2.4 and later) change only for the printer's extruder type. (G4)
- Changes are kept in the browser until you export them, also after a reload. Changed values are marked. (G4)
- Export: the changed presets as Orca JSON files, one file or a zip with the folders. Settings your Orca version no longer knows can be removed on export, also from unchanged presets. (G4)
- Backup: download all your presets, exactly as read, as a zip. (G6)
- Download the table as CSV. (G1)
- For a changed value, the edit box shows what your file holds, with "Back to my value". (G4, remark E1)
- Warnings for values that look odd (G4, feedback point 7). A red "!" for a likely mistake: a line width under 60% or over 200% of the nozzle, or a nozzle temperature outside the filament's range. A small grey circle for a number more than 50% from the printer maker's default (0 and negative values left out). Click a value to mark a row as deliberate; its marks stay hidden until the value changes (0.3.0-dev.4). Filter "Only notes and warnings"; the editor warns while you type.
- Filament tab "By type": all filaments of one type (PLA, PETG, ...) side by side for one nozzle, with "Also set this for the other filaments shown" in the editor. One Undo takes such a change back. (G3, G4, feedback point 9)

## 0.2.0 (2026-11-24)

Feedback round 1 (0.2.0-dev.2):

- The viewer uses the whole window; the table scrolls inside it and the footer stays visible. (points 1, 2)
- Choose which nozzles to show (0.25, 0.40, 0.60); the choice is remembered. (point 3, G3)
- Number columns stay narrow; G-code and notes are shown in full, wrapped, up to 8 lines, with "Show all". (point 4)
- The default column is named after its source ("RatRig default", "Orca library default"); Orca's built-in values are grey italic. (point 6)
- An (i) next to each setting shows Orca's explanation; settings such as "Fan speed-up time" now have their name. (point 5)
- With one printer, its name is shown as text instead of a one-item list.
- "Show all" only appears when a text is cut off. (0.2.0-dev.3, point 4)

- Viewer: choose your Orca data folder and see your printer, filament and process presets side by side per nozzle, next to the printer maker's default. Nothing is uploaded; Chrome and Edge remember the folder. (G1, G2, G3, G6)
- Values that differ from the default are marked, as are settings where the nozzles differ. Bold values are set in the preset itself; hover a value to see where it comes from. (G1, G2, G3)
- Simple, Advanced and All levels as in Orca, filters "only where I differ" and "only where nozzles differ", and search by name or key. (G1)
- Only presets that fit the chosen printer are listed, following their compatible printers condition. (G1)
- Old values Orca converts, such as arc fitting "0", are marked "old". (G1)
- Defaults builder: Orca's page order for the Filament tab, and lists that Orca fills from one value (["100"] equals ["100", "100"]) count as equal.

## 0.1.0

- Defaults builder: reads settings, built-in defaults, labels, levels, pages and groups, and the system profiles of the printer makers it reads (RatRig for now) and the Orca filament library from OrcaSlicer's source, per release. Built for Orca 2.4.2 and 2.5.2. (G1, G2)
- Core: works out the value in effect of every setting of a preset and where it comes from (the preset, a parent profile, or Orca's built-in default), and compares two presets. (G1, G2)
- Core: picks the values for the printer's extruder variant (such as "Direct Drive Standard"), as Orca does when slicing. Checked against a G-code file sliced in Orca 2.5.2: every difference left is explained. (G1)
- First page with the Orca versions SideFin knows, version footer, update message and bug and idea forms.
- Automatic tests, publishing to GitHub Pages, and a weekly check for new Orca releases.
