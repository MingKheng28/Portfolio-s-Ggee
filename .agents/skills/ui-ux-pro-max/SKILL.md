---
name: ui-ux-pro-max
description: "Use for interface behavior, accessibility, responsive layout, design-system decisions, or focused UX review on public and admin screens."
---

# UI/UX Pro Max for this project

Use as a structured complement to the project's design direction. For a focused task, review only the concern the user asked about; do not redesign the entire system.

## Search the bundled catalog when it adds value

For a new page or system-wide visual direction, use `--design-system` without `--persist`. For a focused concern, search one relevant domain; for implementation details, search the installed stack. Keep queries to 2–5 meaningful terms and a useful product or interaction constraint. Run from the repository root; if Python is unavailable as `python`, try `py -3 -X utf8`.

```powershell
python -X utf8 .agents/skills/ui-ux-pro-max/scripts/search.py "keyboard focus form errors" --domain ux
python -X utf8 .agents/skills/ui-ux-pro-max/scripts/search.py "portfolio editorial responsive" --design-system --project-name "Personal Portfolio"
python -X utf8 .agents/skills/ui-ux-pro-max/scripts/search.py "server components client boundaries" --stack nextjs
```

Check the returned domain, result identity, and product fit before using a recommendation. Retry once with a narrower query if the results are empty or off-topic. Do not treat a generic catalog match as project evidence, and do not save an unverified match into project documentation.

## Review priorities

1. Accessibility: semantic controls, keyboard use, visible focus, labels, contrast, and status announced to assistive technology.
2. Interaction: clear actions, predictable feedback, loading/empty/error/success states, and usable touch targets.
3. Responsive behavior: no clipped content or unintended horizontal scrolling; preserve content order and controls on narrow screens.
4. Performance and motion: reserve image space, load media appropriately, avoid unnecessary layout work, and respect `prefers-reduced-motion`.
5. Visual consistency: use current project tokens, typography, components, and CSS patterns.

Read `docs/DESIGN.md` for visual decisions and inspect the actual route/component before editing. Keep implementation within Next.js App Router, React, TypeScript, and the existing CSS approach. Do not add a UI framework, Tailwind, or a new design dependency because an upstream catalog suggests it.

The upstream search script and data catalogs are bundled in this skill under `scripts/` and `data/`; `scripts/search.py` uses Python's standard library and local files. Read `references/quick-reference.md` for the relevant UX domain and `references/pro-rules.md` for a focused pre-delivery review. The catalog is a snapshot, not a replacement for inspecting the app or checking current platform behavior.

Do not use `--persist` or `--force` for this existing design system unless the user explicitly asks to create or overwrite generated design-system files. When current or version-specific implementation detail matters, inspect the installed code or official documentation and state uncertainty rather than presenting a catalog suggestion as verified.

## Reference

- [UI/UX Pro Max source](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
- Bundled upstream `LICENSE` is MIT; catalog/source provenance is recorded in `data/data-provenance.json`.
