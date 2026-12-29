# Portfolio Website: 3D Room Home Page

Project brief and **all decisions agreed with Abdul** (2026-11-16). Read this fully before building.
Where this file and the original brief disagree, this file wins.

**Before any design work, read `design/design-notes.md`:** lessons from Abdul's reference sites, his taste, a review of the phone prototype and a checklist (2026-12-18).

## Revision 16 (2026-12-29): phone motion blur

- **Bon Appetit removed for now** (Abdul): the monitor tabs and mockup page were reverted; commit `f36fa0d` has them if they come back.
- **Camera motion blur on phones while the view moves** (Abdul: "motion blur, not simple blur"; `MOTION_BLUR` in `RoomRenderer.tsx`, strength in `BLUR` / `motionBlur` in `PaceFrames.tsx`, calm mode only): while moving, the room is drawn into a picture with depth, and each pixel is smeared along the path it moved on screen since the last frame (found from its depth and the previous frame's camera, 8 taps), so near things streak more than far ones. The strength eases from 0 to 1 as a flight speeds up and back to 0 as it lands; at 0 the room is drawn straight to the screen as before, so the still frame is untouched. `?blur=0` turns it off. Checked in headless Chrome at 390x844, 3x: strength 0 -> 1 -> 0 over a flight, colors match the unblurred frame, still frame 877 px wide (2.25x). Not yet measured on a real iPhone.
- **Still frame on phones at up to 2.25x** (was 2.5; `isPhone ? 2.25 : 1.5` in `RoomExperience.tsx`).
- **Phone flight lag, analysed and fixed (2026-12-29, Abdul's iPhone 14: "lags while moving").** Measured in headless Chrome at 390x844 3x with the processor slowed 4x; JavaScript was cheap (2 ms per frame), the causes were:
  - *Draw calls had doubled* (115-145 per flight frame, the detailed camera, laptop and books were not merged; 55 before). On phones `StaticMerge` now merges meshes of any color into one (colors written into the vertices, all phone materials are the same matte one), and him and the books are merged whole on phones (`phoneOnly late`; they hold still there). Now 32-58 per frame.
  - *A full shadow + floor/wall redraw in the middle of flights* (about 280 draw calls and 8 passes in one frame, 29-31 ms). It came from hiding him at the monitor: on phones he is now hidden from the camera only (`OFF_CAMERA` layer in `Scene.tsx`), his shadow stays, nothing is redrawn.
  - *The canvas was resized at the start and end of every flight* (1.25x / 2.25x) and the settle fade copied the canvas into a 2D canvas. Now the canvas keeps its full size: moving frames are drawn into a smaller picture and scaled up in the motion blur pass, and the fade to the sharp frame mixes two pictures on the GPU (`makePhoneFrames` in `RoomRenderer.tsx`, `lowFrame` in `PaceFrames.tsx`).
  - *The steady-30 lock* fired when half the moving frames were over 22 ms; now 28 ms (only phones below about 36 fps get locked).
  - Result at 4x slower processor: slowest flight frame 31 ms -> 9.4 ms, typical 5-9 -> 3.6-5.6 ms, no mid-flight spikes. Phone home view matches the previous version (0.47% of pixels differ, on edges); desktop unchanged. Not yet measured on a real iPhone (`?fps=1` shows fps, slowest gap, resolution).

## Revision 15 (2026-12-26): devices show their section on their own screen

- **No opening animation** when an object is clicked: the section appears (0.15 s fade) the moment the camera arrives. The growing outlines (`.zoom-rects`), the sheet's scale-up and the springing `.pop` windows are gone; About's first window simply appears.
- **Monitor, laptop and phone** (`device` in `objects.ts`): the camera stops square in front of the screen mesh (`screen-monitor`, `screen-laptop`, `screen-phone`), computed in `screenView()` in `Scene.tsx`, so the screen fills `deviceFill()` of the view (80% on wide views so the device's frame shows, 94% on upright ones, 86% for the phone). The section is shown in a centered box of exactly that shape, with the same round corners as the 3D screen (`.device-layer` / `.device-screen`; width, height and corner radius in `DEVICE_SCREENS`; the 3D screens use `useScreenGeometry`, and the monitor's frame is rounded too). Abdul wants it exactly on the device's screen, on every screen size. Monitor and laptop show the Rishtay page (work.exe); the phone shows an iPhone-style contact card (`PhoneContact` in `screens/Contact.tsx`). He swivels away from the desk for the monitor and laptop (the camera would be in his head); on upright screens the camera stands further back, so he is hidden once the camera is in front of him. (Abdul tried keeping him still on 2026-12-27; the camera then overlapped him, so the swivel stays.) The laptop is clickable (no hop: his hands rest on it) but a click flies to the monitor, as Abdul asked; it is not in the tour.
- **Phone screen = the iOS Contacts card** (2026-12-27, Abdul: "exactly like an iPhone UI"): light mode, SF / system font, grey initials picture, blue round actions (message, call, mail, instagram), white grouped fields, notch, status bar, home bar. Sizes are real iPhone points (`--pt` = 1/390 of the screen width, `.ios-*` in `globals.css`).
- **Flight back to the desk** is slower and gentler than flying in: 2.2 s on desktop, 1.6 s on phones, `power2.inOut` (`homeDuration`, `phoneHomeDuration`, `flight(calm, home)` in `scene.config.ts`).
- **No textures except the desk's wood grain** (2026-12-27): the surface noise (color blotches, bumps, roughness variation) is off on every object and the rug's weave is gone. `?fxon=noise` brings the noise back for comparison. Lights, bloom and color grade stay.
- **Baked lighting on phones** (2026-12-27, for speed): `BakedLighting.tsx` draws the floor, both walls (with skirting) and the rug once into pictures (straight-on orthographic views, half-float) using every light and the shadows, then shows them as unlit planes; the originals (`userData.bake` in `Room.tsx`, skipped by `StaticMerge`) are hidden. Re-baked whenever the shadows are redrawn (`bakeState` in `PaceFrames.tsx`: something moved, day / night), just before that frame is drawn. The fill light and the bulb's glow light (`userData.bakeOnly`) are on only during the bake, so every other object on phones gets three lights instead of five. The baked surfaces cover 74% of the phone home view. Desktop unchanged. Test in a front tab: background tabs throttle drawing and the calm room can stop mid-flight there.
- **Phone** lies turned (-0.98 rad) so its top points along the camera's path: the flight down to its screen does not roll.
- **New models** (`Devices.tsx`): detailed laptop (rounded aluminium, every key, trackpad, hinge, logo, design tool on screen), DSLR (rounded body, grip, viewfinder hump, dials, layered lens with glass), iPhone 14 (rounded body with soft edges, side buttons, notch, lock screen when lit) and hardback books (covers, cream pages, gold bands, labels).
- **Lamp:** the bulb's glow no longer shows through the shade: the shade is drawn black into the bloom (`bloomBlocker` in `RoomRenderer.tsx`), and the soft glow picture is a fan below the opening only. The water glass is removed.
- **Same lighting moving and still (2026-12-28, phones):** moving frames used to show old shadows and an old bake until the room stopped (day / night, his chair turning, his face light), so the light jumped on the still frame. Now (`PaceFrames.tsx`): instant changes redraw at once (`changedAtOnce()`: day / night, him hidden at the monitor); each moving thing is tracked on its own (`somethingMoved(who)`), and when one stops while the camera flies, shadows and bake are redrawn then, unseen; while the camera stands still and something moves (his wave, a book), only the shadow picture is redrawn every third frame, the bake waits until it stops. His face light is left out of the bake (`userData.noBake`, dimmed during the bake, not hidden, so no shader recompiles). On phones the chair swivels faster (`damp` 8) and snaps to its end, so it is done before the camera arrives. Checked by pixel difference: 0 changed pixels between the last moving frame and the still frame for About, monitor, flights home and day / night.
- **Steady shadow edges on phones (2026-12-28, from Abdul's screen recording):** three.js turns its 5 soft-shadow samples by a per-screen-pixel noise, so at the moving resolution (1.25x) shadow edges were grainy and on the sharp still frame (2x) smooth: every shadow edge switched when the room stopped. `steadyShadows.ts` (calm rooms only) replaces that noise with one fixed angle, so the edge depends only on the shadow map and matches in moving and still frames. Same speed (20.8 ms per frame, 55 draw calls, measured both ways). A wider `shadow-radius` with the fixed pattern looks scalloped: keep `SHADOWS.spread`. `?steady=0` brings the noise back for comparison. What still changes on the still frame is only the sharper outlines of objects (resolution), which is expected.
- **Nothing moves on phones (2026-12-28, Abdul: moving things move their shadows and that looks bad):** in calm mode the books do not slide out, the sketchbook page does not turn, the lamp cord does not dip, and he does not swivel for the monitor or laptop (he is hidden there). For About he does not turn either (Abdul: "it should stay in place, only the camera moves"): he stays in his desk pose, with no hand up and no face light (`useMovesAt` in `Scene.tsx`, `to()` in `Character.tsx`). Measured: 0 changed pixels after the camera arrives at every stop. Desktop unchanged. This replaces the phone swivel (damp 8) and the 1.5 s wave noted above.
- **Sharper still frame on phones (2026-12-28, Abdul):** the still frame is drawn at the phone's own pixel ratio up to 2.5 (was 2, then briefly 3; `isPhone ? 2.5 : 1.5` in `RoomExperience.tsx`), so an iPhone 14 (3x screen) gets 2.5. Moving frames stay at `MOVING_DPR` 1.25, so motion costs the same; only the one still frame per stop is larger (1.56x the pixels of 2x).
- **About fills the phone screen (2026-12-28, Abdul):** on upright phones (below 768 px) the About card takes all the space under his speech bubble, edge to edge (`.deck` top 9.25rem leaves room for the two read cards' title bars), covering him while reading; its dots are a row underneath. Tablets keep the half-screen layout.
- **About cards swipe sideways (2026-12-28, Abdul):** a left swipe brings the next card, a right swipe the previous one, at once, wherever the card's text is (more sideways than up / down, 45 px), decided in `touchmove` (and `touchcancel`), not only on `touchend`: iPhones cancel sideways touches. `.deck` has `touch-action: pan-y` so the browser never takes a sideways drag. The left / right keys do the same. After a sideways move the waiting card sits at the right (`.deck.is-sideways`), so cards come in from and go back to the right; it jumps there unseen first (`is-turning`). Up / down swipes and scrolling still work as before.
- **Title is Product Engineer (2026-12-28, Abdul):** `ABOUT.title` in `about.ts` (phone contact card subtitle), the page title ("Abdul Samad Sohail | Product Engineer") and description in `layout.tsx`, and the About line and bio are written for product engineering. Experience role names are unchanged.
- **Soft switch to the sharp frame on phones (2026-12-28, Abdul: "still flickering on iPhone"):** his recording showed the camera perfectly still for 0.25 s, then every edge jumping about half a pixel on the sharp frame: phones draw without edge smoothing, so edges snap to the coarse 1.25x grid while moving and to the fine 2x grid when still. Now (`PaceFrames.tsx`, `SETTLE_FADE`) the room draws one more low-resolution frame, keeps it as a picture over the canvas, draws the sharp frame under it and fades the picture out in 0.22 s. Moving frames unchanged (20.7 ms, 55 draw calls); the only extra work is one low-resolution frame and one copy per stop.
- **Phone fixes (2026-12-28):** the monitor / laptop page is always laid out at 1280 px wide and scaled to the screen (`VirtualScreen.tsx`, container queries in `WorkScreen`), so it looks the same on a phone as on desktop (scale 1 at 1600x1000). About cards are sized from `dvh` so a browser toolbar never hides their end, and a scroll or swipe anywhere reads the front card to its end before the next one comes. Phones get a large back button on About (round arrow, so the speech bubble keeps its place) and on cream windows (`phone-back`); all back buttons are 44 px tall on phones; About's dots are 44 px tap targets. Every pixel-font text gets `word-spacing` (its own space is very narrow). The first monitor open no longer freezes: only his body is hidden in front of the monitor, never his face light (a light that comes or goes recompiles every shader).
- **Experience** is one stack, newest first; current roles have a red "present" chip. **Contact** (About and phone) has icons. **Loading:** a small "loading.exe" window with a run of red blocks, instead of the pulsing logo. The wait cursor (while loading and while the camera flies) is a 1-bit hourglass (2026-12-28, replaced the wrist watch).
- **Social page (2026-12-28):** "post design / Social" title like the other book pages; the laptop picture is trimmed (`imc-laptop-trimmed.webp`) so the Media Club text sits centered in the open space beside it. Ocean painting a little bigger (55% of its column on desktop). Book page titles (`.page-head`) start below the phone back button.

## Revision 14 (2026-12-26): calm room on phones

- **Phones hold still** (`calm` in the store, set in `RoomExperience.tsx`; `?calm=0` / `?calm=1` forces it): no typing, breathing, head movement, hops or camera sway, and the sketchbook turns one page only. `PaceFrames.tsx` draws only for a few seconds after something changes (a tap, a camera flight, day / night, a drag, a new screen size), then one last frame with fresh shadows, then nothing. Measured in the emulator: 0 frames drawn in 5 s at rest. The frame-rate watcher is off in calm mode (a still room would read as slow). Desktop is unchanged.
- **Phone motion (same day):** while the view moves, phones draw at `MOVING_DPR` (1.25, in `PaceFrames.tsx`); when it stops, one sharp frame at full resolution (2). The switch happens inside the frame being drawn, so the canvas never shows empty. Shadows redraw only when an object moved, never for camera moves alone: moving parts call `somethingMoved()` / `reportIfMoved()` (chair, Abdul, book, page turn, lamp cord, day / night). Checked in the emulator: moving frames 1.25x without a shadow pass (about 74 draw calls), last frame 2x with one (120). `?fps=1` shows a speed readout (`FpsMeter.tsx`) for testing on a real phone.
- **Phone motion, second pass (same day):** a swipe moves the tour as soon as the finger has travelled 45 px, not when it lifts. Phone flights are 1 s with a curve that starts at once (`flight()` / `CAMERA.phoneFlyDuration` in `scene.config.ts`); desktop keeps 1.5 s ease-in-out. The room stops drawing as soon as the camera has arrived and nothing moved for 0.2 s. A tapped section opens only after the camera arrives. Phones draw without edge smoothing (`antialias: !phone`).
- **Phone motion, third pass (same day, Abdul: "smooth on iPhone 14 and laptop"):** measured at 390x844: shadow passes every third moving frame made frames uneven (116 / 116 / 200 draw calls), Abdul waved without end at the About stop, and every move re-rendered the whole room in React. Now on phones: shadows are redrawn only on the final sharp frame (and on the very first frame); `Scene` is memoized and does not listen to `focus` (small wrappers do: `useFocused`); he waves for 1.5 s, then holds his hand up; a phone whose moving frames are mostly slower than 22 ms switches to a steady 30 fps (`SLOW_FRAME` in `PaceFrames.tsx`). Moving frames: 57-75 draw calls, no shadow pass. Desktop unchanged (72 fps, shadows every second frame). `portfolio-prod` in `.claude/launch.json` serves the production build on port 3001 for testing.
- **Testing pass (same day, `testing/test-report-2026-12-26.md`):** tour swipes must be one finger and mostly vertical (1.2x more vertical than sideways), and are ignored on the open phone menu and its backdrop; the steady-30 check starts only after the 4 s loading wake; the loading logo stops pulsing once loaded; touch screens get the "Tap ... swipe" hint at every width; after keyboard use, focus moves to the first button of a section when it opens (never after mouse or touch).
- **Desktop detail (same day, Abdul: "a little more detail, smoother round things, more shades and materials, only on desktop"):** `detail.ts` (`DETAIL.on`, set in `RoomExperience.tsx`; `?detail=0` / `?detail=1` forces it). On desktop round things get about 3x as many sides with smooth shading (`sides()`, used by `Cyl`, the lamp shade, bulb, cord pull, wheels, curtain finials), the desk top and riser get faint wood grain (`useWoodGrain`), the rug a weave (`useWeave`), the ambient light becomes a sky / floor `hemisphereLight` (`ground` in `LIGHTS`), and the laptop, monitor, desk frame and lamp shade are a little glossier. Measured: 7k -> 14.6k triangles per frame, +3 draw calls, still 72 fps. Phones are unchanged (same 6,781 triangles). Abdul stays square.
- **Desktop effects (same day, Abdul asked for procedural noise, key light, bump mapping, roughness variation, refraction, practical lights, bloom and color grade; this overrides the "no bloom / effect chain" note in Revision 13 for desktop):** `FX` in `detail.ts` (desktop only; `?fx=0` turns all off, `?fxoff=noise,grade,lights,bloom` single parts). `desktopShading.ts` patches every material's shader once: world-space value noise for color blotches, roughness variation and bumps (bumps only where the grain is big enough on screen), plus the color grade and film grain at the end of each shader (`grade` per theme in `LIGHTS`). Do not grade or bloom through an extra full-screen picture of the room: that cost 14.4 ms vs 6.1 per frame. Bloom (`RoomRenderer.tsx`) redraws only meshes marked with `bloomSource` (bulb, monitor screen) at 1/4 size, blurs and adds them; the bulb is drawn 25x brighter on desktop so it alone glows. Key light (`key` in `LIGHTS`) and screen lights (`ScreenLight`, `screens` in `LIGHTS`) have no shadows. (The refracting glass of water was removed in Revision 15.) Measured on Abdul's laptop in the pane at 1600x1000: 6.2 ms per frame without, 8.3 ms with all effects. Phones unchanged.
- **No markers on phones:** Abdul tried name tags (in rows with lines, then small ones on the objects) and floating dots, and removed them all (2026-12-26). Phones have no hover labels and no hops; the phone menu lists every section. Do not add markers again unless Abdul asks.

## Revision 13 (2026-12-16)

- **Switching sections:** the next section's content goes into the screen only after the previous one has fully disappeared (`prepare` in `RoomExperience.tsx`); every visit opens fresh at the top (`visit`); scrolling is ignored while the camera flies to a clicked object; `.sheet.is-full` needs its solid background or the room flashes through between pages. Hidden controls are `inert`.
- **Desk quest removed** (badge, checklist, 1984 mode): Abdul did not like the achievement badge. Ignore the desk quest notes in Revision 10.
- **Experience window:** current roles as two cards, earlier ones as a list. Abdul rejected the Gantt-style bars.
- **The character is square again (2026-12-18):** Abdul went back from the round, smooth version to the original one made of boxes (`Box` only). Do not round him again unless Abdul asks; the round version is in git at `8d1855a`. Keep his overall measurements: the seat, desk and laptop clearances depend on them.
- **About windows (2026-12-17):** scrolling to the end of a window's text and scrolling on brings the next window, also without pausing or moving the cursor (`settle` in `wheelSteps.ts`). One strong scroll never skips unread text.
- **3D performance (2026-12-17):** the room is drawn directly to the screen (`RoomRenderer.tsx`: vignette and hover outline; the bulb's glow is a sprite in `Lamp.tsx`). The post-processing library is gone; do not bring back ambient occlusion, bloom or an effect chain: on a laptop's built-in graphics they took 18 of 29 ms per frame. Measured on Abdul's laptop (AMD built-in graphics, 1920x1080): 33-41 fps before, 70-72 after (capped at half of 144 Hz). Dev-only `measure-gpu` event logs ms per frame; `?quality=high` forces the desktop shadow size. If the frame rate drops, only the resolution is lowered.
- **Phone sharpness (2026-12-18):** phones draw the room at up to 2 device pixels per CSS pixel and never below 1.75 (`PHONE_SHARPEST_FLOOR` in `RoomExperience.tsx`); the frame-rate watcher starts 4 s after loading. Before, a slow first second dropped phones to 1, which looked blurry. `?dpr=2.5` forces a starting value for testing. Phone speed (same day): phones start at 2 (not 2.5), use simple matte materials (`CheapMaterials.tsx`), a 1024 shadow picture redrawn every third frame, and a slow phone at the 1.75 floor switches to a steady 30 fps instead of getting blurrier.

## Revision 12 (2026-12-16)

- **Scrolling = one step per gesture** (`wheelSteps.ts`), in the room tour and in About. Trackpads keep sending scroll events after the fingers lift; do not go back to a plain cooldown, it skips steps.
- **Touring by scroll:** Abdul is in the center of the view. Only clicking him (or "open") slides the view over (`aside`) and opens the windows.
- **Awards window:** podium with the two shields from the room (`Awards` in `About.tsx`), sized to its window with `cqh`.
- **Ring background:** no blurred picture. A gradient blends between two hand-picked colors per picture (`picture-colors.ts`) exactly as far as the ring has turned. New pictures need an entry there.
- **Frame pacing** (`PaceFrames.tsx`): the canvas runs on demand, capped on 120 Hz and faster screens, and the shadow map is redrawn every second frame.
- **About layout follows the screen's shape:** upright screens (width <= height) stack him above the windows; low, wide screens (sideways phones) have their own block in `globals.css`.

## Revision 11 (2026-12-16): overrides Revision 10 where they conflict

- **Window title bar stays as it was:** grey, three dots, file name on the right. Abdul rejected the pinstripes.
- **Cursors** are 24px (48px files for dense screens).
- **Picture ring:** pictures go round the outside of an *invisible* cylinder (never draw the cylinder, never bend the pictures). The front picture must be flat, straight and uncropped in its own shape; side pictures turn away. Every picture covers the same area. Tune in `RING`.
- **About:** Abdul sits on the left (`aside` in `objects.ts` shifts the view), windows open on the right. Scroll, swipe or the up / down keys bring the next one (about, toolbox, awards, experience, contact); read ones stack behind and can be clicked. A window with more text scrolls to its end first. On phones he is in the top half, windows in the bottom half. No dragging.

## Revision 10 (2026-12-16): modern pass with an 80s Macintosh feel

Not pushed or deployed until Abdul approves it.

- **Opening a screen:** outlines grow from the object while the camera flies (`.zoom-rects`), then the screen scales up from the middle (`.sheet`); closing shrinks it back. Small windows spring open in turn (`.pop`, `--order`). Only transform and opacity animate. Motion curves are the `--ease-*` variables in `globals.css`. `screenOpen` now lives in the store.
- **Generative AI = spinning ring** (`PictureRing.tsx`), from Abdul's sketch: flat front picture, side pictures nearly edge-on and slightly taller (the ring curves towards the viewer). Spins by scroll, drag / swipe, side-picture click, arrow keys. Clicking the front picture shows it large and uncropped. Tune it in `RING` and `place()`.
- **About** (`About.tsx`): on wide screens four windows around Abdul that can be dragged by the title bar (about me, toolbox with tabs, awards, experience as a time line), a speech bubble, and contact buttons. Phones get the same pieces as one page. `certifications` in `about.ts` became `awards`.
- **Windows:** pinstriped title bar with a centered name.
- **Cursors:** 1-bit arrow, pointing hand, open / closed hand, and an hourglass while the room loads and while the camera flies (was a wrist watch until 2026-12-28). Drawn by `scripts/make-cursors.py` into `public/cursors`; set at the end of the desktop styles in `globals.css`. Do not add `cursor: pointer` in CSS; use a button / link or `.cursor-hand`.
- **Desk quest** (`src/components/game/`): nine things to find (seven sections, the lamp cord, a full ring spin), saved in the browser (`desk-quest`). Finds are announced only back at the desk. Finding all unlocks **1984 mode**, a dotted black-and-white view of the room (`MacEffect.tsx`).

## Revision 9 (2026-11-30): phone layout

- **Phone header** (`Nav.tsx`, below 768px): cream logo left, cream "Portfolio" wordmark centered (`public/wordmark-portfolio-cream.png`), menu button right styled like the navbar (cream, black outline, red under-shadow; turns into an X). The desktop navbar is unchanged.
- **Phone menu:** a cream card under the header listing every section in tour order (numbered) plus a day/night button. It replaces the horizontal swipe bar of Explore buttons, which is now desktop-only.
- **Phone home:** "Hello / I'm Abdul Samad" at the bottom (2.25rem above the safe area) with a bottom fade; the tap/swipe hint sits under it. A soft top fade keeps the title readable.
- **Phone camera:** `CAMERA.overviewPortrait` (fov 58, framed to include the desk and the trophy table) on portrait screens instead of widening the lens. On narrow screens the lens is animated with the same GSAP curve as the camera, and each close-up's lens is capped so the view only ever zooms in (no zoom-out-then-in). Dev-only: every fly-in logs `zoom-trace <stop>: ... worst shrink X%` to the console; it should be 0.0%. The 3D room pauses behind a covering screen only after the camera arrives.
- **Day / night** is one round icon button (sun / moon, `.icon-button`) at the bottom right of the home screen on all screen sizes; it replaced the text item in the desktop Explore dots and the phone menu. The room layer uses `overflow-clip` so focusing a button can never scroll it.
- Phone header sizes: logo 44px tall, "Portfolio" title 3.4rem tall.
- **Images:** screens use `SiteImage` (loads immediately, retries up to 3 times). Never use `loading="lazy"` inside the screens: they scroll in their own panel and Safari never starts lazy images there. After the room loads, every image in `image-sizes.json` is pre-downloaded in the background (3 at a time, low priority, skipped on data saver). `/images/*` is cached by browsers for a week (`next.config.ts`); give a replaced image a new file name.
- **Phone performance:** resolution starts at up to 1.75x on phones (sharper) and steps down to 1.25x, then to lite mode, if the frame rate drops (`PerformanceMonitor` in `RoomExperience.tsx`). `viewportFit: "cover"` in `layout.tsx` enables safe-area insets.

## Revision 8 (2026-11-16): phones

- **Phone layout** lives in one `@media (max-width: 767px)` block at the end of `globals.css` (smaller type scale, tighter sheet inset, compact floating page buttons, paper note grows with its text, smaller logos).
- **Home on phones:** "Hello" block sits above the desk (top 21%) with a top-down gradient; hint reads "Tap around my desk · swipe for a tour".
- **Trophies:** tapping a shield shows its label for 3.5s (phones have no hover). Still not a link.
- **Lite mode** (phones) also halves the lamp shadow map.
- **Still-image fallback:** when WebGL is unavailable (or with `?still=1`), `public/room-still.jpg` replaces the canvas; every screen still opens from the Explore buttons and navbar. To refresh the picture after changing the room: run the dev server, open the home page at desktop size and press **P** (`DevStillCapture` in `Scene.tsx` posts to `/api/dev-still`, which only works in development).
- Not yet tested on a real phone; frame rate on phones is unmeasured.

## Revision 7 (2026-11-16)

- **Click outside to close:** while a screen is open, a click anywhere outside its window (the margin beside cream windows, the room between the About panels, around the Contact card) closes it and flies back to the desk. Full-screen pages have no outside; their back button and Escape still work.
- Screen pop-up delay is 0.9s (`CAMERA.screenDelay`, counted from the click): with the 0.6s slide it lands just as the 1.5s camera move ends.
- VR headset screen reads "Currently working on my FYP HEHE".
- Room shadows: Abdul rejected variance (blurred) shadows. Keep the default PCF shadows with `SHADOWS.spread` near 1. This three.js version dithers PCF edges with per-pixel noise, so a larger radius (it was 5) looks grainy / "sketchy".
- Character fit (2026-11-30): seat raised to 58 cm (`SEAT_TOP` / `SEAT_LIFT` in `Chair.tsx`; gas lift, backrest, armrests, jacket and his shins follow), forearms tilted (`FOREARM` 1.5) so hands rest on the laptop above the 75 cm desk, thighs slope down to clear the desk's front rail. `normalBias` is 0.004 (0.02 detached small shadows); curtains receive but don't cast shadows. Dev-only `measure-scene` event logs mesh bounds by color to the console for clipping checks.
- Performance (2026-11-30): `StaticMerge.tsx` combines same-looking meshes in parts that don't animate internally (room, curtains, desk, riser decor, laptop, chair, monitor, camera, VR headset, trophy table) into one mesh per look; originals are hidden, not changed. Draw calls 386 -> 242 per frame, CPU 4.7 -> 2.8 ms per frame. Do not wrap things with internal animation (books, sketchbook page, character limbs). Dev-only `measure-perf` event logs draw calls / CPU time.
- Shadow quality (2026-11-30): ripple pattern was shadow acne, fixed with `SHADOWS.normalBias`; jagged edges were low shadow-map density, fixed with a 4096 map (2048 on phones) and `SHADOWS.focus` 0.86 (checked: no shadows clipped versus focus 1).
- Mixed Media: first text centered in its column, second sketchbook centered, no shadow on the paper note.

## Revision 6 (2026-11-16)

- **Mixed Media spacing system:** 6rem between blocks, 4rem between a text and its object. Text uses `--fs-feature` (larger, this page only). The second sketchbook matches the first one's height; the white paper note sits at the far left edge; ocean painting and bag/dragons images are large with clear space around them.
- **Social:** the Media Club text is centered in the space left of the laptop.

## Revision 5 (2026-11-16): overrides earlier revisions where they conflict

- **One type scale for the whole site**, set in `globals.css`: `--fs-body` (all paragraphs and lists) and `--fs-small` (labels, captions). Use `.text-body` / `.text-small` / `.paper-text`; do not hard-code other text sizes.
- **Cream windows have no visible scroll bar** (they still scroll).
- **Mixed Media:** solid very dark grey background (`#141414`), no paper texture. The studies sketchbook image is cut on its right side in the source file, so it sits flush against the right screen edge. `prepare-assets.py` trims the transparent margins of all `art-*` images.
- **Logofolio:** five white logos (no Rishtay logo), no grid lines, each in the same invisible box so they align.
- **Trophies:** a side table against the right wall with two shields (`Trophies.tsx`, `TROPHIES` in `scene.config.ts`). They hop but are not clickable; hover shows the award.
- **Dev server CSS lag:** after editing `globals.css`, Abdul's dev server serves the previous version until the file is saved once more. Save twice (append a newline) and confirm with `curl` before testing.

## Revision 4 (2026-11-16): overrides earlier revisions where they conflict

- **Navbar shows only on the home (desk) view.** It slides away whenever an object is selected.
- **Dark screens are frameless** (`frameless: true` in `Screens.tsx`: books, sketchbook, camera): edge to edge on black, no window chrome, a "back" button top-left, and page buttons floating at the bottom. Cream screens (Rishtay, VR, About, Contact) keep the retro window.
- **Scroll performance:** the 3D canvas stops rendering once a screen covers it (`paused` in `RoomExperience.tsx`); Mixed Media uses a pre-darkened paper texture (no CSS blend) and no CSS filters.
- **Dev server note:** Abdul's `npm run dev` sometimes serves stale CSS after edits to `globals.css`. Re-save the file (or append a newline) to force a recompile, and avoid running `next build` while his dev server is up.

## Revision 3 (2026-11-16): overrides Revision 2 where they conflict

- **Screens follow the Figma frames** (page "2025", section "New"). Frame node ids: Mixed Media `2030:507`, Social `2035:980`, Gen Ai `2151:333`, Desktop - 7 `2034:807`. Open one with `?node-id=2030-507`; set zoom to about 26% and drag the canvas to pan (scrolling barely moves it).
  - Mixed Media: red script title with scribble, pencil text left + studies right, portraits, taped paper note + ocean painting, dragons, centered pen text, big pen notebook.
  - Generative AI: dark, small "generative ai" title, rows of images at one shared height (full, pair, pair, pair, full, pair, pair, full).
  - Social: full-width bands (Media Club text + laptop, phone mockup, team collage, arch dining image, Gourmet text + 3x3 posts on a brown gradient).
- **Object mapping:** monitor = Rishtay; sketchbook = Mixed Media + Illustrations (2 pages); camera = Generative AI; books = Logofolio, Packaging, Social (3 separate pages, dark background, white PNG logos); VR headset = "Currently working on it ;)".
- **No placeholders anywhere** except that VR line. Do not add placeholder text or boxes.
- Multi-page screens use page buttons under the window title bar (`pages` in `Screens.tsx`).
- Pop-up sits lower so there is clear space under the navbar (`.sheet` inset in globals.css).
- Home text: left side, vertically just below the middle, tight line spacing. Overview camera sits further left and higher so the VR headset is visible.
- Scroll tour order (2026-11-30): About me, User Interface, Logos/Packaging/Social, Mixed Media, Generative AI, Game Design, Contact; then back to the desk. The Explore dots use the same order (`TOUR` in `objects.ts`).
- Abdul wants good design judgment applied, not just literal instructions.

## Revision 2 (2026-11-16): these decisions override anything below that conflicts

Abdul reviewed the first build and changed direction:

- **The home screen is only the 3D room.** No 2D section below it and no separate pages. The old `/product`, `/games`, `/brand`, `/art`, `/about` routes and the MDX case studies were removed.
- **Sections open as pop-up windows over the room.** Click an object: camera flies in, waits 1 second (`CAMERA.screenDelay`), then the screen slides up from below (ease-in). Content is in `src/components/screens/Screens.tsx`; the window frame is `Window.tsx`.
- **Look: Abdul's Figma style**, not a new design: cream `#ecdcb8`, navy `#2b4066`, red-orange `#c9502e`, retro windows with a grey title bar and three dots ("about.exe"). Mixed Media uses dark crumpled paper with red type.
- **Fonts:** headings Code 7x5 (`src/fonts/Code7x5.ttf`); body Consolas via the system font stack (the Consolas files are Microsoft's and are not shipped); navbar "Portfolio" wordmark is a rasterized PNG of Birds of Paradise (personal-use font, file not shipped). `fonts/Consolas-Font` and `fonts/birds_of_paradise` are git-ignored.
- **Navbar:** cream pill with logo, `about` (camera to Abdul), `work` (monitor), `contact` (phone), and the wordmark.
- **About:** camera centers on Abdul; heading above him, two windows left and right (bio/education/tools/certifications/languages, and experience/skills/contact). Text is in `src/content/about.ts`. On small screens it is one pop-up.
- **Home text:** "Hello" (Code 7x5) + "I'm Abdul Samad" (Consolas) on the left over a dark gradient.
- **Room:** plain floor with a small rug (no tiles); every clickable object does a small hop every few seconds (`BOUNCE`); desk objects must not overlap; the monitor screen has no text.
- **Loading:** Abdul's logo fading in and out.
- **Scroll** still steps the tour (monitor, VR headset, sketchbook, camera) but only moves the camera; a chip offers "open".
- **Content:** Abdul's images are in `content/images-everythingelse/`. `python scripts/prepare-assets.py` converts them to `public/images/*.webp` and builds the logo and wordmark files. Object-to-screen mapping is in `src/config/objects.ts`.
- Abdul runs his own `npm run dev` on port 3000; use that server for testing instead of starting another.

## Project overview
Personal portfolio for **Abdul Samad Sohail**, a final-year BS Software Engineering student at ITU Lahore and an award-winning UI/UX designer (SOFTEC 2026, GDG ITU Code Rush 2026). Targets **product design** and **game UI/UX / level design** roles; also does photography, video, branding, and art.

Core identity line: **"I design and build interactive experiences, from apps to games."**

The home page is an interactive **3D, low-poly recreation of his real room corner**: he sits at his desk typing on a laptop under a warm hanging lamp. Desk objects are clickable doors into portfolio sections. Everything else is fast, readable 2D pages.

**The 3D room is Abdul's main focus.** Take the time needed to make it great. Target: v1 by end of December 2026.

## Working mode (agreed)
- **Work in checkpoints** (changed 2026-11-16 to save tokens): build a part, stop, let Abdul review. Done so far: 3D room and character, interactions and scroll tour, nav, 2D pages and MDX case study template (all with placeholders). Remaining: real content, still-image fallback for weak devices, performance check on a visible screen, GitHub + Vercel deploy. Content pulled from Figma is in content/figma-notes.md; placeholders are listed in content/PLACEHOLDERS.md (regenerate with `npm run placeholders`).
- **3D room first**, then 2D pages.
- Commit after each step with a clear message (git is initialized locally; GitHub comes at the end).
- Keep 3D objects as separate, well-named components (`Desk.tsx`, `Monitor.tsx`, `Character.tsx`, ...).
- Keep all tunable values (dimensions, colors, lights, camera positions, tour stops) in one central config: `scene.config.ts`.
- Prefer simple, readable code. Abdul is a designer-developer and will tweak things himself.
- Self-test in the built-in browser (desktop + mobile widths) and compare the room against the sketch before handing off.

## Reference: the sketch is the source of truth
`reference/room-sketch.jpg`. **Follow the sketch closely** for layout, proportions and object placement.
Build a dev-only **sketch overlay toggle** (sketch drawn semi-transparently over the canvas) to line up camera, corner, desk and curtains.

### Camera
- **Low 3/4 view** into the room corner (Abdul's correction: low, not high). Slightly looking down at the desk.
- The wall corner line is a little right of center. Desk + chair occupy the upper-middle of the frame; empty tiled floor fills the lower part.
- Ceiling out of frame; the hanging lamp's cord comes down from above the top edge.

### Layout (as drawn in the sketch)
- **Left wall = window wall.** Curtain rod with round finials, two long folded curtains to the floor, a dark strip of window visible in the gap between them.
- **The desk's back is against the left (window) wall**, its right end in the corner against the right wall. The right curtain hangs **behind** the desk (its folds are visible under the desktop).
- **Chair** in front of the desk's right half, turned toward the desk; its back faces the viewer's right; a **jacket draped over the chair back**.
- Walls: plain off-white, thin skirting boards. Floor: large square tiles aligned with the walls (diagonal on screen), visible grout.

### Desk
- Dark metal frame, light wooden/laminate top. Default 120 × 60 × 75 cm (W × D × H).
- Raised riser along the back (~12 cm), lower shelf near the floor.
- **Under the desk: boxes and stacked books/files. NO PC tower.**

### On the desk (left → right, per sketch)
- On/near the riser: tall upright item at far left (phone stand or small speaker), pencil holder, small speaker cube, **monitor** (center-left), tall speaker, brush holder, small cup, **upright books/folders** at the right end.
- On the desktop: **phone** lying flat (front-left), **DSLR with lens** (in front of the monitor), **open sketchbook with pencil** (front-center), **laptop** (center-right, where the character types), **VR headset** (right).

### Added (not in sketch)
- **Character** seated in the chair, typing on the laptop; jacket stays draped behind.
- **Hanging pendant lamp** above the laptop/sketchbook, with a clickable pull cord.

## Character
- Low-poly stylized Abdul, built and animated in code.
- **Black hair, light-brown skin, Clubmaster glasses**, black t-shirt, baggy pants, sneakers. No detailed face needed.
- Animations: idle typing, subtle breathing, occasional small head movements, head gently follows the cursor, **turns toward camera and waves when clicked** (About).

## Visual style and lighting
- Stylized low-poly, warm and cozy indie-game room. Consistent detail level, flat or soft shading.
- Palette: warm off-whites, soft woods and greys, dark metal, a few accent colors on objects.
- **Dark mode is the default:** night; pendant lamp's warm (~2700K) light pooled on the desk is the visual focus; cool, dim moonlight from the window; soft shadows; subtle bloom on the bulb; gentle vignette.
- **Light mode:** daytime version of the room. Toggled by pulling the lamp cord (and synced with the 2D site theme).

## Interactions
| Object | Section | Behavior |
|---|---|---|
| Monitor | Product Design `/product` | Camera flies to screen; screen shows case study thumbnails |
| VR headset | Games + VR Podium FYP `/games` | Camera moves in, fade into games |
| DSLR camera | Photography & video `/art#photography` | Zoom toward lens/viewfinder |
| Sketchbook | Art `/art` | Zoom in; pages can flip |
| Upright books/folders | Visual & Brand `/brand` | One book slides out |
| Phone | Contact | Screen lights up with links |
| Character | About `/about` | Turns and waves |
| Lamp pull cord | Light/dark mode | Toggle |

- **Scroll / pinch = guided tour:** overview → **monitor** → **VR headset** → **sketchbook** → **camera** → then the page scrolls down into a normal 2D intro section (intro line + quick links). Scrolling up reverses.
- **Click any object** to jump straight to it (including phone, books, character, lamp cord).
- **Drag = small, limited rotation** only; the composition must never break.
- Hover: outline/glow + small text label + pointer cursor.
- At each stop: smooth GSAP camera move and a panel with the section name and an "Enter" button.
- Always show **"Back to desk"** when zoomed in.
- First load: subtle hint "Click around my desk to explore."

## Pages
- `/`: 3D room + 2D intro section below (identity line, quick links)
- `/product`, `/games`, `/brand`, `/art`, `/about` (bio, awards, experience, two resume downloads: Product and Game, contact)
- MDX case studies with one shared template: Cover → Overview → Challenge → Research → Process → Final design → Outcome
- **New design**, dark and warm to match the room. Do NOT reuse the old Figma portfolio's colors or design.
- **Clearly marked placeholders** wherever content is missing. Abdul will supply real content.
  - Every missing image gets a **placeholder image** in its real slot, at the intended aspect ratio, labeled with what goes there (e.g. "PLACEHOLDER: VR Podium hero screenshot, 16:9"). Store them in `public/placeholders/` and reference them from content files so Abdul can swap them by replacing one file.
  - Missing text gets placeholder text clearly marked `[PLACEHOLDER: ...]`.
  - Keep a running list of every placeholder in `content/PLACEHOLDERS.md` (what it is, where it's used, file path) so Abdul knows exactly what to send.

## Content source: old Figma portfolio
https://www.figma.com/design/EKBSoLSqZouNOxsCRlGUDu/Portfolio?node-id=0-1&t=wfVRAkyRJI3EFHLS-1
- Use it **only for content** (bio, projects, case study text, awards, experience). Ignore its colors and layout.
- **Access confirmed (2026-11-16):** the link opens view-only in the built-in browser with no sign-in. Figma renders on a canvas, so read it from screenshots: click the canvas, zoom/pan, and screenshot each frame. If it needs sign-in or isn't viewable, ask Abdul to set sharing to "Anyone with the link can view" or export frames as PNGs into `reference/figma/` and paste text into `reference/content.md`.
- Save extracted content to `content/` so it's reusable; mark anything uncertain.

## Tech stack
- Next.js (App Router) + TypeScript, Tailwind CSS, MDX
- React Three Fiber, Drei, @react-three/postprocessing, GSAP
- Hosting: Vercel free tier, `*.vercel.app` subdomain (no custom domain). Deployed from GitHub.
- Environment: Windows, Node 22, npm 10, git installed. GitHub CLI (`gh`) is NOT installed; use plain git.

## Usability and performance
- Nav bar always visible (Product · Games · Brand · Art · About) + "Skip to portfolio".
- Light loading screen; interactive within a few seconds on a normal connection.
- Every clickable 3D object reachable by keyboard, with screen reader labels.
- Mobile: lower pixel ratio, fewer effects, large tap targets; still-image + buttons fallback on weak devices.
- Low draw calls (merge/instance), capped DPR, compressed assets, lazy-load heavy parts.
- 2D pages fast and readable without the 3D scene.

## Build steps
1. Setup: Next.js + deps, folder structure, `scene.config.ts`, git init.
2. Room + camera: walls, skirting, tiles, ceiling, real scale; low 3/4 camera; sketch overlay toggle.
3. Window + curtains.
4. Desk (frame, top, riser, lower shelf) + under-desk boxes and books/files (no PC).
5. Desk objects.
6. Chair + jacket.
7. Character + animations.
8. Lighting and mood: dark default, light mode, shadows, post-processing.
9. Interactions: hover, click fly-to, scroll tour, limited rotation, back button, lamp cord, object effects.
10. Home 2D intro section + persistent nav + skip button.
11. Content extraction from Figma, 2D pages, MDX case study template, placeholders.
12. Loading screen + keyboard/screen reader access.
13. Mobile + performance pass.
14. Self-test in browser (desktop + mobile, compare to sketch) and fix.
15. Hand off to Abdul for review; then GitHub repo + Vercel deploy (Abdul creates the accounts).

## Still needed from Abdul (later, not blocking)
- Viewable Figma access (if the link doesn't open)
- Real content not in Figma: images, art, photos, video reel link, resume PDFs (Product + Game)
- Room photos / real desk measurements (optional; defaults used otherwise)
- GitHub and Vercel accounts (step 15)
