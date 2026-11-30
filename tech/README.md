# QuantumYield technology showcase

A standalone static site for quantumyield.tech, separate from the root ecosystem explorer. No environment variables or backend required. Serve this directory over HTTP; JavaScript uses native ES modules. `python3 -m http.server 4173 --directory tech` from the repository root is sufficient.

## Design and editorial boundaries

The reference was Joby Aviation's public homepage (read November 29, 2026): immersive, full-screen opening, editorial technology storytelling and a sequenced journey. This is an original QYX interpretation, not a pixel-identical clone or a reproduction of proprietary animation code. No Joby logos, photographs, video, typefaces, aircraft or trademarks are reused. Hero terrain and all network/sculpture graphics are original SVG/CSS. Actual source-site visual/animation parity was not established by its text-only page extraction.

The North America map and regional copy are explicitly aspirational. No actual offices, rollouts, partnerships, approvals, customers, returns or production readiness are asserted. Replace illustrative coverage only with approved evidence. External destinations retain existing catalog metadata; no financial transactions occur on this site.

The full catalog is an independent snapshot of `src/catalog.js` at main commit `cecbee74867a22d802e120959280a71fcb4725b5` (19 families, 63 entries). Update deliberately alongside the original inventory, preserving unpublished/null destinations. It is not an interoperability or uptime audit.

## Brand provenance

Existing owner-supplied originals copied byte-for-byte from `feat/immersive-explorer-navigation` at `0e491495891238e467d3d1c57b2206bb0b35a8c2`:

- `quantumyield-white.png`, `q-emblem-white.png`: `QYX_Curated_Transparent_PNGs.zip`, supplied November 25, 2026, provenance recorded in that branch's `public/brand/asset-manifest.json`. Low-resolution original wordmark remains bounded; no registration is implied.
- `QYXTrademarkDisplay-Variable.woff2`: `QYX_Trademark_Display_Font_Family_v2.0.zip`, variable upright weights 600–900, SHA-256 `92a48081c80b569d062329d53cd8bcc8556b44895de13e4ed284e69e7a90104d`. Used for sculpture lettering only in this separate editorial treatment; normal system type is used for body/UI. No pending design PRs were changed or merged.
- Favicon: existing ecosystem source.

## Interaction checks

Technology tabs support arrows/Home/End; regional selectors expose pressed state; project search and category filters combine; null URLs show no launch action. Native modals support Escape, focus restoration and backdrop dismissal. Motion pause is stored when possible, OS reduction always wins, background tabs pause animations, and motion is decorative only. Content is never opacity-hidden by reveal effects.

Project deployment: `quantumyield-tech`, with this directory as the project root. Static Vercel configuration is included; the root application's files/configuration are unchanged. Publish through review and preserve this directory-root mapping for future deployments.

## Homepage refinement

The homepage adds a persistent opaque-on-scroll header with active-section markers, dual hero entry points, catalog-derived family/entry counts, three featured project-family dialogs and a rounded directory treatment. Shared SVG symbols replace decorative font glyphs in controls. Featured buttons use the same catalog and project modal as the directory; closing the modal restores the invoking button. Expanded-navigation links transfer keyboard focus to the destination section. Original brand assets, catalog destinations, editorial disclaimers and no-JavaScript readability are retained.
