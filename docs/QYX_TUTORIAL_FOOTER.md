# Fullscreen tutorial invitation

A follow-up to the viewport-polish branch (base `0e491495891238e467d3d1c57b2206bb0b35a8c2`). No catalog, destination, brand asset or edition-palette changes. This is an application enhancement, not another static concept render. No production promotion is included.

## Flow

- After 1.5 seconds a nonmodal, branded bottom invitation slides upward for 280ms. It sits above the section dock and never automatically requests fullscreen or moves focus.
- The invitation defers to open native dialogs, focused page controls/typing, mobile navigation and background tabs. Its own controls remain usable. Escape snoozes it for the current page. Explicit dismissal or starting the tour saves `qyx-ecosystem:tutorial:v1 = dismissed`, using storage-safe handling.
- “Start fullscreen tour” requests browser fullscreen only in response to the user's click. “Stay windowed” opens the same guide without fullscreen. Unsupported browsers show “Start quick tour”; denied requests leave the windowed guide working with a visible explanation.
- Three steps explain fullscreen, section navigation/search and appearance/motion preferences. Native dialog semantics provide modal behavior, keyboard navigation and Escape dismissal. Previous/Next and a visible “Step n of 3” progress state are included.
- Closing/finishing returns focus without scrolling. Fullscreen entered by the guide is released on close; an existing user fullscreen session is preserved. A delayed fullscreen result after guide dismissal is immediately released.
- “Quick tour” in the existing informational footer always reopens the guide, even after persistent invitation dismissal. The informational footer remains in document flow; the invitation does not replace it.
- Shared semantic tokens and original QYX PNGs follow the current edition. Paused/OS-reduced motion removes the entrance animation entirely; content never depends on the animation finishing. Solid backgrounds need no new blur. Mobile/short windows use bounded scrolling, safe-area clearance and 44px actions.

## Reproduce

`npm ci`, `npm test`, `npm run build`; serve the built output with `npm run preview -- --host 127.0.0.1 --port 4181`, then run `npm run test:tutorial`.

The focused Playwright script checks invitation/dismiss persistence/replay, native modal focus/Escape, all three steps, retained explorer state, fullscreen entry/exit/ownership, denied/unsupported fullscreen, blocked storage, reduced motion/pause, desktop/mobile/short-window bounds and representative light/dark rendered contrast. It writes local screenshots and results outside the repository. Existing regression/viewport checks accept `QYX_BASE=http://127.0.0.1:4181`.

Browser fullscreen permissions and Escape handling vary by browser; physical iOS/Android and native assistive technology are not certified by Chromium tests. The invitation is intentionally not a focus-stealing alert or a forced fullscreen interstitial. The tutorial does not clear search, category, story, theme, product hashes or scroll. Final design approval and production promotion remain review decisions.

## Verification caveat

The retained 13-group browser regression suite and seven original viewport checks passed locally. The additional `verify-viewport-policy.mjs` suite reports five failing groups (landscape search visibility, ambient-motion timing, fullscreen-denial setup/assertion, enlarged-text overflow and aggregate page errors). The same five groups also fail on an independently built, unchanged base checkout at `0e491495891238e467d3d1c57b2206bb0b35a8c2`; the denial mock itself attempts to set `requestFullscreen` on a null document element during initialization. These failures were not hidden, disabled, or claimed as passing. They remain separate viewport-policy work outside this tutorial change. This evidence does not establish every underlying cause; some are timing/setup-sensitive.
