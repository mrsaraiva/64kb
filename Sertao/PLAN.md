# 07 · SERTÃO

*Há beleza mesmo onde a água é pouca.*

A photorealistic short about a single night in the Brazilian Northeast.
The camera spends a whole night waiting for one flower. Morning finds
the same stones, the same low waterline and a little pollen on a wing.

**Original production plan** · 80 seconds · 4,800 frames at 60 fps · stereo at 48 kHz
· one Linux x86-64 executable of at most 65,536 bytes

## One place

Set the film on an imagined smallholding outside Quixadá in Ceará's
Sertão Central. Use the [state environmental department's description of
the monoliths](https://www.ce.gov.br/sema/gestao-de-ucs/unidades-de-conservacao-de-protecao-integral/monumentos-naturais/monumento-natural-os-monolitos-de-quixada/)
to guide the skyline. Give one isolated rock dome a deep cleft, visible
again in silhouette at night. This is a portrait of one corner of the
Sertão. The farm and the precise arrangement of the land are invented.

Lay out a shallow açude west of the camera, a fence running east toward
a clay-tiled house, and a mature mandacaru beside the nearest post. A
faded mineral band runs high around the exposed bank. Below it, a narrow
crescent of water remains. One handful of pale stones, a bent wire and
the split dome let us recognize the place across changes of scale.

The [Brazilian Forest Service's mandacaru profile, p. 195](https://www.gov.br/florestal/pt-br/centrais-de-conteudo/publicacoes/publicacoes-diversas/Restauraoecolgicacomsistemasagroflorestais.pdf#page=194)
describes green stems through drought and white flowers opening at night.
A [field study of Cereus jamacaru](https://pubmed.ncbi.nlm.nih.gov/37646712/)
recorded a hawkmoth pollinator. Use that encounter for this particular
night. The film makes no prediction about rain or a fixed flowering date.

## Sunset to dawn

| Film time | Lens | Image and sound |
| --- | --- | --- |
| 00–09 s | 32 mm | Face west just above the bank. The setting sun doubles in the remaining water. Move sideways until the reflection slips behind a stone. Wind and a distant, irregular livestock bell establish the space. |
| 09–19 s | 85 mm | Follow a long shadow up the fence post. The wire catches the last direct light. Rack focus past it to a closed bud. A few plucked notes answer the bell. |
| 19–31 s | 50 mm | At blue hour the sunlit ridge turns violet. One warm square appears under the eaves. The last note hangs as the insect chorus takes over. |
| 31–45 s | 24 mm | A locked southern view compresses hours. The stars turn behind bare branches. The white tip of the bud slowly spreads on the lower right. End the time-lapse before cutting closer. |
| 45–57 s | 100 mm macro | The outside petals peel back in staggered groups. A faint light passes through their overlapping edges. Follow the stamens into focus. A soft wing sound enters from the left. |
| 57–65 s | 100 mm macro | In real time, a hawkmoth brakes into a hover. Its shadow crosses the flower, the proboscis reaches in and the stamens yield. A few grains cling to it as it leaves. Give the encounter eight seconds without music. |
| 65–74 s | 40 mm | Follow the moth out toward the eastern sky. A first bird answers another across the valley. A rim of light catches the tips of the cactus spines. The house light goes out. |
| 74–80 s | 32 mm | Return to the exact opening position facing west. The cleft in the rock is now front-lit. The same waterline reflects pale sky. Place **SERTÃO** in the sky, including the tilde. Let the last bird call finish before black. |

Keep the closing shot dry. No rain, sudden green-up or added water.
The opening and closing shots should tell the story even with the sound off.

## Photographic treatment

* **Light.** Compute daylight, twilight and moonlight in linear HDR. Choose
  a single reference night before production. Compute solar and lunar
  directions offline for the latitude and date, then embed a few direction
  keys. Keep the moon low enough in brightness for the chosen star exposure.
  Use the same light directions for rocks, petals, shadows and reflections.
* **Sky.** Rotate a seeded star sphere around the local celestial axis
  following [diurnal motion](https://science.nasa.gov/wp-content/uploads/2023/09/Astrophotography_Guide.pdf#page=28).
  Use an analytic Milky Way band with dark dust lanes. The star field is an
  artistic reconstruction. Avoid naming constellations unless their positions
  are verified. Integrate short arcs over the time-lapse shutter.
* **Land.** Compose the distant domes from warped distance fields, bake
  them to a mesh at startup and add erosion streaks along drainage paths.
  Use thin broken slabs, gravel, hoof marks and hard soil near the water.
  Restrict fine cracking to exposed mud. Place dry thorn scrub in uneven
  stands with occasional surviving leaves. Anchor every noise field in
  world space to prevent texture crawl.
* **The flower.** Sweep ribbed stems and generate spine clusters along the
  ridges. Shape individual petals with curved surfaces and a thickness map.
  Vary curl, translucency and opening delay by whorl. Preserve texture in
  the white petals. Their brightness must respond to shadow.
* **The moth.** Animate body pitch, wing roots, flexing tips and a coiling
  proboscis on separate curves. Sample the wing sweep across the shutter
  to avoid reversed or frozen motion at 60 fps. Reserve full geometry for
  the close-up. Keep the tiny moving shadow on the petals.
* **Camera.** Favor a still tripod and short, deliberate moves. Use depth
  of field sparingly. Render the close-up with multiple lens samples,
  contact shadows and transmitted light. Keep a single exposure curve
  per shot and preserve dark, quiet areas of the frame.
* **Sound.** Synthesize wind through branches with filtered noise, the
  bell with inharmonic resonances, and a viola-like doubled string with
  two detuned delay lines. Derive the wing noise and stereo position from
  the moth animation. Compose an original phrase that returns at dawn.

## Fit and verification

Reuse the collection's NASM player and EGL capture approach. Embed all
GLSL, score data and lettering. Generate meshes and lookup tables in
memory. Reference material informs the design only. No photographs,
textures, recorded audio, fonts or star catalogs ship with the demo.

| Allocation | KiB |
| --- | ---: |
| ELF, imports, SDL2, EGL, timing and export | 9 |
| Music and environmental sound | 6 |
| Land, architecture, vegetation and animation | 15 |
| Daylight, sky, water, materials and shadows | 17 |
| Macro flower, moth and finishing | 10 |
| Camera, timing and lettering | 3 |
| **Target** | **60** |
| **Reserve** | **4** |
| **Maximum** | **64** |

These are estimates. Measure the stripped ELF on both reference toolchains
after every pass. Prior demos showed a full page of linker variation.

1. **Prove the close-up first.** Make a six-second loop of one moonlit
   flower and a hovering moth. At 4K inspect the silhouette, wing blur,
   petal overlap and shadow. At 720p the approach and contact must still
   read. Simplify the distant sky before cutting the contact shadow.
2. **Prove the landscape.** Render sunset and dawn from the same transform.
   Overlay the frames to verify identical shorelines. Check the sun is
   visible only in the west-facing sunset view. Ask whether the location
   reads as the Caatinga without the title.
3. **Prove the night.** Inspect the time-lapse at playback speed for
   flicker, frozen stars and trees sliding against the sky. If volumetric
   haze strains the budget, use a height-dependent extinction integral.
4. **Finish the film.** Check random access against sequential frames,
   all 3,840,000 stereo sample pairs and the final decoded frame. Target
   live 720p and offline native 4K60. Run the collection tests and rebuild
   from the release archive before publishing.

[Collection](../README.md) · [Roadmap](../ROADMAP.md)
