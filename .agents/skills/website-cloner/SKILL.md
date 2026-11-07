---
name: website-cloner
description: "Use when the user supplies a website URL or screenshots and asks to recreate, match, or reverse-engineer that interface."
---

# Website reference recreation

Use this workflow only when the user requests a rebuild or close match to a supplied reference. A reference does not authorize replacing unrelated project pages.

- Read the project instructions, `README.md`, and `docs/DESIGN.md`; map the requested source pages to existing or new routes before editing.
- Inspect the full source at the relevant desktop and mobile widths. Scroll through it and exercise meaningful menus, tabs, forms, and hover/focus states. Distinguish scroll-driven behavior from click or timed behavior.
- Record the section order, typography, layout, assets, and interaction states that the implementation needs. Use the source's real assets where permitted and identify missing/unavailable details instead of guessing.
- Build editable local components with this repository's Next.js, React, TypeScript, and CSS conventions. Preserve unrelated routes, shared styles, verified portfolio content, and existing dependencies.
- Compare the local result with the reference at matching viewport and interaction states when a browser is available. Correct the largest structural and visual differences first; describe any remaining mismatch accurately.

## References

- [AI Website Cloner Template](https://github.com/JCodesMore/ai-website-cloner-template)
- [Inspection guide](https://github.com/JCodesMore/ai-website-cloner-template/blob/master/.agents/skills/clone-website/references/inspection-guide.md)
