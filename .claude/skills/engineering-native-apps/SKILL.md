---
name: engineering-native-apps
description: "Plan or improve iOS/Android app architecture, PWA/Capacitor or native lifecycle, permissions, storage, safe-area UI and native build verification. Use for mobile application work and platform-specific acceptance."
---

# Mobile application architecture

Identify the current delivery type first: responsive web, installable PWA, Capacitor/other shell or native application. Preserve functioning architecture unless the task calls for a migration; native screenshots and signed installable packages are different deliverables.

- Establish minimum OS/SDK versions, navigation and lifecycle, offline/cache policy, app identity, icons, permissions, deep links, safe areas and error recovery. Use the project's existing platform APIs and libraries and verify uncertain current SDK requirements with official docs.
- Separate screen/UI state from business rules, server responses and durable preferences. Keep persisted data versioned and validated, use secure platform storage for sensitive values, and don't create new account or booking behavior by implication. Clean up listeners on screen/lifecycle change; treat background/resume, rotation and interrupted actions explicitly.
- Test real touch, keyboard/accessibility, dynamic text, narrow/wide layouts, app resume, offline reload, permission denial and local state restoration. Browser WebKit/Chromium emulation is helpful but does not confirm actual iOS native, Safari standalone or Android devices.
- Build only the authorized target; do not add signing identities or credentials, purchase developer accounts, publish to stores or replace a working app without separate approval. Record build configuration, artifact, exact revision and installation instructions. Missing physical devices/signing are NOT RUN, not PASS.

For user-facing mobile experience use `engineering-mobile-ux`; for release/security conditions use `engineering-secure-release`.
