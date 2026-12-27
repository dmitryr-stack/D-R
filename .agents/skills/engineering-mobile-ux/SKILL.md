---
name: engineering-mobile-ux
description: "Implement or review mobile-first web/PWA and native app UX, navigation, touch, forms, accessibility, responsive layouts and performance. Use for visual redesign and product acceptance, not merely decorative mockups."
---

# Mobile product UX

Start with the product's actual users, their frequent tasks, existing navigation and brand. If a reference is provided, extract useful hierarchy, interaction and composition, not a literal clone. Preserve working routes, underlying data and meaningful actions. Do not force identical styling across different products.

- Keep primary tasks reachable in the first useful screen and by the thumb. Use clear typography and restrained color; meaningful glass and motion should not impair contrast or responsiveness. Use native components in native apps; describe CSS glass accurately as an approximation. Do not invent public facts, availability, ratings or prices.
- Use readable layouts, 44px interactive targets where practical, safe area padding, dynamic text/zoom, keyboard focus, reduced motion/transparency and forced-color fallback. Include empty, pending, failure and offline states. Use visible labels rather than decorative-only controls.
- Preserve real calculations, navigation, local drafts and dialogs; do not add a false button or simulated success. Avoid unnecessary assets/requests/dependencies; track actual gzip/asset size separately from lab LCP/INP and real-device speed. Profile only where tools and scope support it.
- Test real interactions across representative phone/desktop sizes and locales as relevant. Capture actual code screenshots, inspect them visually, fix obvious alignment/overflow/contrast issues and retest. A generated mockup is a reference, never proof of a functioning app.

Deliver actual implementation or visual evidence with an exact revision, before/after when useful, and specific unverified device/native-install limitations.
