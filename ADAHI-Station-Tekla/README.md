# ADAHI Treatment Plant + Storage Building — Tekla Structures 2026 model

Tekla model of the ADAHI treatment plant station (PEB steel + RC bunkers) and the storage building, generated through the Tekla Open API from PowerShell.

## Contents
- `model/` – Tekla model "New model 4" (`.db1`, attributes, filters). The history, backup, clash-history and lock files are left out.
- `scripts/` – build scripts (run in Tekla's process, dot-sourced, with the model open):
  - `runall.ps1` – full rebuild: build2 … build11, then filters and phases
  - `build2` frames · `build3` bracing, crane, walkway · `build4` girts · `build5` concrete + sandwich panels
  - `build6` doors · `build7` stairs · `build8` 316L bunker lining · `build9` grating (one part per panel)
  - `build10` storage building (RC frame, blocks, openings, ladder) · `build11` ground surface + RC truck ramp
  - `filters.ps1` – view / presentation filters (1–9) and colour representation · `phases.ps1` – erection phases 1–17 + P/Q stage filters
  - `clashnative.ps1` + `ClashNative.cs` – Tekla clash check · `boltaudit.ps1` – bolt grip / edge-distance audit
  - `site/terrain_from_TR-MP-801.py` – builds `terrain.json` from the road grading plan TR-MP-801

## Presentation filters (View → Object group)
1 ALL PROJECT → 2 HIDE WALL + ROOF CLADDING → 3 HIDE BLOCK WALLS + DOORS → 4 STEEL ON CONCRETE → 5 TREATMENT PLANT ONLY → 6 ALL STEEL → 7 WITHOUT PURLINS + GIRTS → 8 MAIN STEEL → 9 MAIN FRAMES ONLY.
Colour representation: `PRESENTATION WEB-FLANGE`.