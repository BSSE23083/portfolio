# Test report: 26 December 2026

Black box and white box testing of the portfolio. Run against the production build served locally (`portfolio-prod` in `.claude/launch.json`, port 3001) and against the live site, in the built-in browser.

Screen sizes:
- Phone: iPhone 14 size, 390 x 844, at 2x
- Phone held sideways: 844 x 390
- Tablet: 768 x 1024
- Laptop: 1280 x 800

**Result:** 7 problems found, all fixed and retested. Nothing failed on the retest.

**Limit:** this computer cannot run Safari on an iPhone or measure its graphics chip. Phone tests use the phone's size and touch input in Chrome.

---

## 1. White box (from the code)

### 1.1 Static checks

| Check | Result |
|---|---|
| TypeScript (`tsc --noEmit`) | Pass |
| Production build (`npm run build`) | Pass |
| ESLint | 15 errors, 7 warnings: the same count as before this work. 11 errors come from the React Compiler rules flagging three.js objects changed inside animation frames (normal for React Three Fiber). 4 flag `setState` inside effects. The 7 warnings are unused `eslint-disable` comments in `Screens.tsx`. None affect what visitors see. |
| Every image path in the code exists in `public/` | Pass (12 paths) |
| Every entry in `image-sizes.json` has a file | Pass (62 of 62) |

### 1.2 Code review findings

| # | Where | Finding | Fixed |
|---|---|---|---|
| W1 | `PaceFrames.tsx` | The "steady 30 fps" decision also counted frames from the first seconds after loading, when any phone can look slow. It is permanent for the visit, so a fast phone could get stuck at 30 fps. | Yes: it only starts watching once loading is over. |
| W2 | `RoomExperience.tsx` | Swipes that start on the open phone menu or its backdrop were not ignored, so they also moved the tour. | Yes |
| W3 | `RoomExperience.tsx` | Swipe detection only looked at up / down distance: a sideways drag with a little vertical movement, or a two-finger pinch, counted as a tour swipe. | Yes: a swipe must be mostly vertical and one finger. |
| W4 | `RoomExperience.tsx` + `globals.css` | The loading logo's endless fade animation kept running on a hidden full-screen layer above the room after loading. On iPhones that can keep the screen working every frame. | Yes: the animation stops once loaded. |

### 1.3 Branch tests (each code path forced in the browser)

| Path | How it was forced | Expected | Result |
|---|---|---|---|
| Phone at rest | Wait 2 s on the desk | 0 frames drawn | Pass (0) |
| Phone camera move | Swipe | Low resolution (1.25x), no shadow pass, one sharp 2x frame with shadows at the end, then rest | Pass (57-75 draw calls per moving frame, 1 shadow frame, ends at 2x) |
| Wake on returning to the tab | `visibilitychange` event | Draw briefly, then rest | Pass |
| Day / night | Theme button | Draw briefly, shadows updated once at the end | Pass (11 frames, 1 shadow update) |
| Drag on the room | Touch pointer events | Draw while dragging, then rest | Pass |
| Slow phone, steady 30 fps | 24 ms of extra work per frame during moves | Later moves at a steady 30 fps | Pass (35 ms between frames) |
| Slow loading must not trigger 30 fps (after fix W1) | 24 ms extra work during the first 3 s after load | Next move at full speed | Pass (21 ms, the pane's normal speed) |
| Wave on phones | Tour to About | Waves 1.5 s, holds hand up, room rests | Pass |
| Back from a full-screen section | Open Mixed Media, Escape | Rest as soon as the camera arrives (no 4 s wait) | Pass (0 frames after 2.5 s) |
| `?calm=0` on a phone | URL | Continuous drawing like a laptop | Pass (about 50 fps, shadows every 3rd frame) |
| `?calm=1` on a laptop | URL | Rests like a phone | Pass (0 frames at rest) |
| `?still=1` | URL | Still picture instead of the 3D room; sections still open | Pass |
| `?fps=1` | URL | Speed readout top left | Pass |
| Laptop | Normal load at 1280 px | Edge smoothing on, continuous drawing, shadows every 2nd frame | Pass (72 fps) |

---

## 2. Black box (as a visitor)

### 2.1 Phone (390 x 844)

| Test | Result |
|---|---|
| Home: header, "Hello", hint, day / night button, no console errors | Pass |
| Menu opens, lists 7 sections in tour order | Pass |
| Each of the 7 sections opens from the menu and closes back to the desk | Pass |
| Pictures load in every section (no broken images) | Pass |
| Tapping objects in the room: monitor opens User Interface, Abdul opens About | Pass |
| Swipe tour: desk, About, User Interface, Logos, Mixed Media, Generative AI, Game Design, Contact, back to desk | Pass |
| Swipe backwards through the tour; at the desk a backward swipe does nothing (by design) | Pass |
| A section opens only after the camera arrives | Pass |
| About: windows step forward and back by scrolling / swiping | Pass |
| Generative AI ring: arrow key, next button, tap the front picture for a large view; Escape closes only the large view | Pass |
| Books: Logofolio / Packaging / Social page buttons; each page opens at the top | Pass |
| Sketchbook: Mixed Media / Illustrations pages | Pass |
| Contact: phone, email and Instagram links; tapping outside the card closes it | Pass |
| Swipe on the open menu must not move the tour | **Failed, fixed (W2)**, retest pass |
| Sideways drag must not move the tour | **Failed, fixed (W3)**, retest pass |
| Pinch must not move the tour | Fixed (W3), retest pass |

### 2.2 Laptop (1280 x 800)

| Test | Result |
|---|---|
| Hover shows the object's label and outline | Pass |
| Click monitor opens User Interface; clicking the margin outside closes it; navbar returns | Pass |
| Navbar: about, work, contact | Pass |
| Explore dots: 7 labelled buttons, each opens its section | Pass |
| Scroll tour through all 7 stops and back to the desk | Pass |
| Keyboard: Tab reaches the Explore buttons with a visible focus outline; Enter opens the section | Pass |
| After opening a section by keyboard, focus moves into it | **Failed, fixed (B1)**, retest pass: focus lands on "Close and go back to the desk" |
| Mouse users never see a focus ring they did not ask for | Pass (after the B1 fix) |

### 2.3 Tablet and phone held sideways

| Test | Result |
|---|---|
| Tablet 768 x 1024: desktop navbar, room framed, hint visible | Pass |
| Phone sideways 844 x 390: navbar and room fit | Pass |
| Hint wording on a sideways phone said "Click ... scroll" | **Fixed (B2)**: touch screens now read "Tap around my desk to explore · swipe for a tour" |

### 2.4 Page health

| Test | Result |
|---|---|
| All 62 images the page loads return OK | Pass |
| Title, description, icon, language, viewport set | Pass |
| Console errors during all tests | None |
| Link preview picture (`og:image`) | Missing: links shared in WhatsApp or LinkedIn show no picture. Not a bug; could be added. |
| Instagram link opens in the same tab | Note: on a phone it usually opens the Instagram app anyway. |

---

## 3. Fixes made

| # | Problem | Fix | File |
|---|---|---|---|
| 1 | Swipe on the phone menu moved the tour | Touches that start on the menu or its backdrop are ignored | `RoomExperience.tsx` |
| 2 | Sideways drag or pinch moved the tour | A swipe must be one finger and mostly vertical (1.2x more vertical than sideways) | `RoomExperience.tsx` |
| 3 | Slow loading could lock a phone at 30 fps | The speed check starts after loading (4 s) | `PaceFrames.tsx` |
| 4 | Loading animation ran forever, hidden | Stops once loaded | `RoomExperience.tsx` |
| 5 | Sideways phone hint said "Click ... scroll" | Touch screens get "Tap ... swipe" | `RoomExperience.tsx` |
| 6 | Keyboard focus was lost when a section opened | Focus moves to the section's first button, only after keyboard use | `RoomExperience.tsx` |

## 4. Not covered

- Real iPhone Safari speed (needs the phone; use `?fps=1`).
- Screen reader read-through (VoiceOver); only labels and focus were checked.
- Slow network loading.
