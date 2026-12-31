# D | R · Superpowers engineering method

Verified reference: [obra/superpowers v7.1.0](https://github.com/obra/superpowers/releases/tag/v7.1.0), signed commit 522986dabe61efd8bee711a6ffe30df679cf6195, MIT. This is a software engineering method and skill set, not a model or entitlement. Use the existing D | R Engineering Team Kit and Eval Engine, not a new platform. No upstream hooks, telemetry, global installation, scripts, credentials, or model calls are required or enabled.

## The local workflow
1. Define the real user flow + acceptance for one small change; isolate it in the existing candidate branch and preserve the original site/backend. Use the smallest change that satisfies the acceptance. Separate picture-based design evidence from functionality.
2. **TDD**: write a failing reproducer for a new defect (verify it fails for the intended reason), then apply the smallest fix and see the same test pass. Keep the existing tests. No fabricated red result for a test written after implementation. [Reference](https://github.com/obra/superpowers/blob/v7.1.0/skills/test-driven-development/SKILL.md).
3. **Systematic debugging**: inspect real evidence, trace the root cause, form one hypothesis, repair and rerun. Don't change a test to hide a bug. If the behavior is deliberately redesigned, change an obsolete exact-color assertion only with a new rendered contrast/geometry assertion. [Reference](https://github.com/obra/superpowers/blob/v7.1.0/skills/systematic-debugging/SKILL.md).
4. **Review and verify**: independent scope/code review, inspect actual source-rendered mobile home and task screenshots, run all original Eval Engine checks, Chromium, and WebKit. Save exact SHA and actual results; physical phone, live ingress/D1, and independent external reviews remain separately marked. [Review](https://github.com/obra/superpowers/blob/v7.1.0/skills/requesting-code-review/SKILL.md) · [Verification](https://github.com/obra/superpowers/blob/v7.1.0/skills/verification-before-completion/SKILL.md).
5. Preserve every prior revision and never merge/deploy without owner approval. Compare bundle size before/after; do not claim performance based solely on gzip size.

## Six concrete acceptance paths

| Case | User path and evidence | Failure to reproduce before fix |
|---|---|---|
| Schwaketenbad | date/duration and two sliders → estimate → local restore/reset, six tabs | invalid draft, offline restore, clipped label; selected/ripple states |
| Bodensee-Therme | visit day/special hours → real schedule/price → profile | date state, narrow-width time range, shadow/gloss does not move hit target |
| Belegungsplan | week and three facility tabs → actual counts → attendance status and cancel | incorrect counts/status, underline state mismatch, keyboard focus |
| THE SALON | choose price enquiry → booking draft → expand section/dialog and return | selection lost, dialog focus not restored or controls overlap |
| Freshbites | choose protein/extras → live menu sum → local save and reload | false price, max extras, status announcement, motion disabled when user requests |
| DANCE4YOU | filter/course/week → trial draft and calendar → reset | empty filters, incorrect real selected state, compact rail and reduced motion |

Run the existing `node scripts/eval-engine.cjs` and the private existing browser CI. All six apps must stay healthy at 320/390; WebKit touch modes at 375/390/430. Keep source CSS compilation and offline cache contract check reproducible. Do not equate any previous SHA or role template with today's verified result.

### Applied evidence for this change
- Browser CI on motion candidate `a129174a40de8c5f08bafd4341fd8f992e42443c`: 121/122 Chromium, 25/25 WebKit. Confirmed cause: test expected an absent pseudo-element in reduced motion, but Dance's earlier checkmark is meaningful state. Preserve the mark, use a separate animated indicator, and verify both.
- Independent read-only review found that Planner replaces the slot DOM on attendance updates and CSS transition alone was insufficient; also redundant lifecycle remounts replaced the shared quick-action node, risking focus loss. Targeted real browser regressions added; preserving stable action/focus and transitioning a genuinely changed glyph over stable date+lesson+pool identity.
- Measured compiler RED: exact previous compiler blob `c6c0f7722679325c904f697fe087684a8566f369` failed the foreign-keyframe assertion (exit 1). Same assertion GREEN with motion-only pruning, while ordinary and unknown keyframes are preserved. Aqua asset budget remains 54 KiB (actual 53.9 KiB); no further cap increase. Local 330/330 tests and six automatic checks passed; exact-head browser CI is required before publication.
