# Design notes: what Abdul's reference sites teach

Studied 2026-12-18. Read this before designing anything for the portfolio. Take principles, never copy a site's signature idea.

## What was actually seen

| Site | Seen | Not seen |
|---|---|---|
| igloo.inc | Opening, first scroll scenes | Later scenes, phone version |
| activetheory.net | Opening, three scroll steps | Project pages, phone version past the loader |
| unitedcarriers.com | Hero, stats section, phone hero | Lower page |
| phantom.land | Work wall, careers page, both on phone | Project pages |
| resn.co.nz | Loader, start of the crystal drop | Everything after it |
| sub.global | Structure, text styles, project data | Its visuals (stayed on the loader) |
| rauno.me, robin-noguier.com | Opening screens | The rest |

dennissnellenberg.com, lusion.co and obys.agency only showed loaders. The test browser ran at about 2 fps, so nothing here judges a site's real speed or smoothness.

## Each site in one idea

- **Igloo:** one object is the whole story. An igloo of stone blocks in a snowy valley comes apart, glows and rebuilds, then becomes a line drawing. Nearly one hue. Text is tiny and sits in the corners.
- **Active Theory:** the logo is a physical thing. Glass and metal, hanging in dark space, turning as you scroll while particles and colour change around it.
- **United Carriers:** show the business, do not describe it. A dotted globe with live routes. Huge square-cut headline, lit by a gradient that sweeps through. After the dark hero, a plain white page with enormous numbers.
- **Phantom:** the work is the interface. A wall of projects on a gently curved black grid, each tile with client, type and year. Elsewhere, one paragraph at display size does the talking. Their ghost mascot is the only ornament.
- **Resn:** a brand mark turned into a cut crystal. A slow reveal: light catches a few edges before you understand the shape.
- **SUB:** total restraint. Black, one typeface, only 12px and 16px text. Every project gets a code and the same list of facts. Confidence through discipline.
- **Rauno:** one sentence, one yellow circle, perfect spacing. Precision can be the whole show.
- **Robin Noguier:** one project at a time, with a picture that bends and the page colour taken from the project.

## What they share (Abdul's taste)

1. **One unforgettable object**, not many small effects. You can describe each site in a sentence.
2. **Depth and material.** Glass, stone, light, fog, grain. Nothing important is a flat shape.
3. **Dark, narrow palettes.** One temperature, one accent. Colour arrives as light.
4. **Extreme scale contrast.** Very large or very small type, little in between. A neutral grotesque for speech, a monospace for facts.
5. **Small facts make it feel real:** year, place, role, local time, project code. Only true ones.
6. **One continuous place.** Scrolling moves a camera through it; it does not swap slides.
7. **Motion has a cause.** Scroll, touch or light drives it. Seen in code: about 0.3s for buttons, 0.7s with a soft landing (`cubic-bezier(.22,1,.36,1)`) for large moves.
8. **The frame is quiet.** Logo in one corner, one or two links, one pill button.

## Where not to follow them

- They sell agencies. Abdul needs a recruiter to reach his work in seconds: name, role and first project without waiting.
- No long loader. Show something real at once.
- 8 to 11px labels are too small on a phone. Use 13px or more, with readable contrast.
- Live 3D already hurt his phone. Get the depth from pre-rendered pictures or frames, and keep live effects tiny.
- Scrambled text and sound are easy clichés. Skip them unless they mean something.

## Honest review of our "drop" prototype

Good: one idea linking every screen, scroll tied to the finger, confident type, real work, one focus per screen.

Weak:
- **Flat.** Solid colour fields and vector shapes. No light, material or depth, which is what all the references have.
- **Nine separate tricks** (pencil, doors, headset, numbers) instead of one world.
- **Resn already owns a drop.** A falling drop as our main idea would look borrowed.
- Every title is the same width and weight, so nothing is quiet and nothing peaks.
- The VR headset is generic clip art.
- Cream, navy and red at equal strength feel like a poster, not a place.

## Direction to try next

**Abdul's own logo as the object.** The calligraphy is the one thing no other site has. Make it solid (dark glass, lacquer or brushed metal) in a deep navy night, lit by one warm light the colour of his desk lamp.

- Home: light slides along the strokes until the name can be read.
- Scroll: the camera travels along one stroke; each project sits further along it, with its own light.
- Cream becomes the light, red the single accent, navy the dark.
- Type: one grotesque, big or small, plus a monospace for true facts (year, role, tools).
- Phone: pre-rendered frames played by scroll. Text stays real text. First screen readable immediately.

## Checklist before showing Abdul a design

1. Can it be described in one sentence that fits nobody else?
2. Cover the logo: does it still look like his?
3. Is there one peak, with quiet around it?
4. Does each movement have a cause?
5. Is there light or material, or only flat shapes?
6. Can a recruiter see his name, role and one project within five seconds?
7. Is every fact true?
8. Is it smooth on his own iPhone?
