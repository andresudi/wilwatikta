# Asset provenance

This register covers every file shipped from `public/assets` and the
procedural audio created by the application. It is a release gate: a media
file must not be added to `public/assets` until its row records its creator,
creation method, source, license, modifications, and use.

## Shipped files

`public/assets` contains no files in this release. There are therefore no
downloaded, copied, recorded, or generated media files served from that
directory.

| Filename | Creator | Creation method | Source | License | Modifications | Use |
| --- | --- | --- | --- | --- | --- | --- |
| _None_ | Not applicable | The directory is empty | Not applicable | Not applicable | Not applicable | No file-backed assets are shipped |

## Procedural browser audio

The following layers are synthesized at runtime by project-authored
TypeScript in `src/audio/AudioDirector.ts`. They are project-owned code
output, contain no external recording or copied sample, and are not stored
as shipped media files.

| Layer | Creator | Creation method | Source | License | Modifications | Use |
| --- | --- | --- | --- | --- | --- | --- |
| Wind and vegetation | Wilwatikta project | Deterministic browser-generated noise through a low-pass filter | No external source | Project-owned; distributed under the repository license | Gain follows zone mix and wind strength | Field and bamboo ambience |
| Insects and birds bed | Wilwatikta project | Browser oscillator synthesis | No external source | Project-owned; distributed under the repository license | Pitch and gain authored in code; gain follows zone | Paddy, water, and bamboo ambience |
| Irrigation and sanctuary water | Wilwatikta project | Deterministic browser-generated noise through a band-pass filter | No external source | Project-owned; distributed under the repository license | Gain follows zone | Paddy irrigation and petirtaan ambience |
| Footstep bed | Wilwatikta project | Browser triangle-wave oscillator | No external source | Project-owned; distributed under the repository license | Gain follows player speed and surface-zone mix | Walking feedback |
| Settlement bed | Wilwatikta project | Deterministic browser-generated noise through a low-pass filter | No external source | Project-owned; distributed under the repository license | Gain follows zone | Village, market, craft-yard, and gate ambience |
| Market activity bed | Wilwatikta project | Browser oscillator synthesis | No external source | Project-owned; distributed under the repository license | Gain follows market zone and visible NPC activity | Distant social texture |
| Spatial market voices and work events | Wilwatikta project | Short browser oscillator events positioned with Web Audio panners | No external recording; no lexical dialogue | Project-owned; distributed under the repository license | Seeded pitch from event identity; concurrency capped in code | Non-lexical nearby market activity |

## Audit procedure

Before release, enumerate `public/assets` recursively and reconcile every
file with this register. Remote media URLs are not permitted as a substitute
for a provenance row. Package and preserved reference-source licensing are
tracked separately in `NOTICE.md` and the repository source manifest.
