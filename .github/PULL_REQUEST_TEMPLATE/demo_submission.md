---
name: Demo Submission
about: Submit a new 64 KiB procedural audiovisual demo to 64kb.msaraiva.org
title: "Demo: <Title> (<Track>)"
labels: ["submission"]
---

## Demo Summary

- **Title:**
- **Directory:** `<DemoName>/`
- **Track:** `pure-asm` / `native-64k` / `web-64k`
- **Category:** `cinematic` / `retro-hw` / `pixel-worlds` / `graphic-art`
- **Author:**
- **Native Binary Size:** `_____ bytes` (if applicable, `<= 65,536 B`)
- **Web HTML Size:** `_____ bytes` (`<= 65,536 B`)
- **Duration:** `___ seconds`
- **Photosensitivity Warning:** None / Lightning flashes / Rapid strobing

## Technical Highlights

Briefly describe the rendering, synthesis, or size-coding techniques used:
-
-

## Pre-Submission Checklist

- [ ] Read [CONTRIBUTING.md](../../CONTRIBUTING.md)
- [ ] All pixels and audio are 100% procedurally generated (zero external assets, zero network calls)
- [ ] Native ELF binary `<= 65,536` bytes and passes `make -C <DemoName> check` (if `pure-asm` or `native-64k`)
- [ ] Standalone web player `site/dist/<DemoName>.html` `<= 65,536` bytes (`cd site && python3 build.py`)
- [ ] Local judge passes: `python3 site/judge.py --demo <DemoName>`
- [ ] Original work released under the repository's MIT license
- [ ] PR only touches `<DemoName>/` and `site/catalog.json` (no unrelated infra edits)
