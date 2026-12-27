---
name: engineering-interface-polish
description: "Refine an implemented interface or design system through optical alignment, reusable tokens, meaningful motion, accessibility and visual finish. Use for production frontend polish and reference-to-code work, not for unverified concept images."
---

# Design engineering polish

Audit actual rendered screens and reference material. Decide what to preserve: brand, route, data, interaction and already working responsive behavior. Select one typography, spacing, radius and color system per product; explain what genuinely distinguishes it.

- Extract existing variables and reusable component styles before adding overrides. Keep optical alignment, nested radii, line spacing and text wrapping deliberate. Use restrained shadows/borders and actual assets. Avoid clever-looking decoration that obscures useful content or consumes a tap area.
- Use semantic elements, clear labels, visible keyboard focus, readable contrast, native select/dialog behavior where it fits, error notices connected to their controls and reduced-motion/forced-color alternatives. A custom widget needs equivalent keyboard, touch and assistive behavior. Tap targets and safe areas matter more than a decorative animation.
- Animate a meaningful state change, usually 150–300 ms, and test reduced-motion. Keep transitions scoped to the required properties and avoid continuous animations, excessive blur, layout shift, duplicated observers or heavy dependencies. Native Liquid Glass and web CSS approximations are different implementations.
- Inspect real before/after screenshots at representative widths. Check top alignment, unwanted gaps, overflow, awkward wrapping, dock overlap and focus order. Ensure the intended CTA is accessible without forcing a large scroll; preserve the application's function. Test actual interactions; visual screenshots alone do not prove behavior.

Deliver actual code and a concise visual QA report with concrete evidence, separate from conceptual art. Measure asset size or real performance only with the appropriate tools.
