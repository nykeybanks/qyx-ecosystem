# Viewport and navigation polish — November 29, 2026

This follow-up is based on the exact 15-edition preview head `71cb4a4436b5e78f7b92e6b60172b01175df5741` (PR #2). It intentionally does not replace the target with the current production/default-branch application or mix in the independent motion-only PR #3. No catalog entries, destination URLs or brand PNG bytes change.

## Experience

- Viewport-fit landing composition at ordinary desktop/phone sizes, with fluid typography, a tighter independent mobile orbital layout and catalog-derived inventory totals. Small/short windows and enlarged text expand the document naturally. No scroll trapping, mandatory snap, fixed-height clipping, auto-fullscreen or OS shell.
- Persistent four-section navigation uses native anchors and visible/semantic `aria-current="location"` reading-position feedback. Scrolling never overwrites product hashes. Activation focuses the destination section; keyboard focus remains visible above the bottom dock.
- Header and dock are measured with ResizeObserver to reserve actual clearance, including wrapping/enlarged navigation labels and safe-area padding. Fixed controls do not cover the final footer or focused product actions.
- One-tap search focuses the existing search without clearing the current query/category. `/` works outside inputs/contenteditable/composition/modifier keys and never steals native-modal focus. The character shortcut can be disabled in Visual editions; its preference is storage-safe and separate from appearance/motion. Search remains available without the shortcut.
- Optional native browser fullscreen is user-triggered, available only where supported, announces a denied request and stays synchronized on browser exit. Viewport fit does not depend on fullscreen API access. Fullscreen support and browser chrome behavior vary, especially on mobile.
- SVG search/fullscreen/scroll controls and a CSS menu icon avoid adding more font-dependent icon glyphs. Existing unrelated decorative glyphs are not redrawn as brand artwork. Original logo geometry/bytes and all 15 edition semantics are retained.
- Small hover/focus lifts and bounded ambient-light breathing add feedback; artwork is not recolored, cropped or distorted. New ambient motion obeys OS reduction, the existing pause state, document visibility and the existing offscreen policy. Content remains visible without animation.

## Implementation and checks

`src/viewport.js` owns progressive navigation/search/fullscreen behavior; `src/viewport.css` is a focused final component refinement layer after the existing tokens. No runtime dependency or framework change. `index.html` retains the explorer landmarks and adds semantic controls/navigation. The prior 15-edition regression script is unchanged.

Run `npm test`, `npm run build`, and (with the production preview running on port 4180) `npm run test:viewport`. For the retained broader regression suite: `QYX_BASE=http://127.0.0.1:4180 npm run test:browser`. Viewport checks cover desktop/phone fit, six responsive sizes, satellite collision/clearance, section focus/active state, search behavior, fullscreen enter/exit/unsupported/denied paths, modal state preservation, reduced motion/transparency and rendered contrast on all fifteen editions. Browser evidence is local until the exact published-head preview is checked; see the follow-up PR for hosted results.

Native fullscreen tests are Chromium tests, not a guarantee of every browser's permissions policy or physical mobile browser behavior. No external destination services or financial flows are exercised. Final art direction and production promotion remain separate review decisions.
