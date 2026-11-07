# Project Agent Skills

Project skills live in `.agents/skills/` and are available for automatic selection. At the start of each request, use [AGENTS.md](../AGENTS.md) to route the task to the smallest relevant skill set. Read the selected skill before implementation; do not load every skill by default.

These are project-specific adaptations of the linked sources. Some links are code libraries rather than agent skills, and some upstream workflows require external tools. This setup keeps the useful guidance local without importing unrelated stacks or silently adding dependencies.

## Skills and source mapping

| Source repository | Local skill | Use it for |
|---|---|---|
| [React](https://github.com/react/react) | [react-app-development](../.agents/skills/react-app-development/SKILL.md) | React/Next.js app code, rendering, hooks, state, and client/server boundaries. React's internal contributor skills are for maintaining React itself. |
| [Commander.js](https://github.com/tj/commander.js) | [commander-cli](../.agents/skills/commander-cli/SKILL.md) | A requested Node.js CLI with commands/options; not ordinary maintenance scripts. |
| [Google Stitch Skills](https://github.com/google-labs-code/stitch-skills) | [stitch-design](../.agents/skills/stitch-design/SKILL.md) | Stitch-specific designs, screens, design-system extraction, or code transfer. Check MCP availability first. |
| [Scroll World](https://github.com/oso95/scroll-world) **(important)** | [scroll-world](../.agents/skills/scroll-world/SKILL.md) | An explicitly requested immersive, scroll-driven 3D world or cinematic landing experience. Paid media generation is gated. |
| [Hallmark](https://github.com/Nutlope/hallmark) | [hallmark](../.agents/skills/hallmark/SKILL.md) | A Hallmark-named design pass or anti-template critique. Its rigid upstream CSS rules are not project-wide requirements. |
| [Frontend Slides](https://github.com/zarazhangrui/frontend-slides) | [frontend-slides](../.agents/skills/frontend-slides/SKILL.md) | A real slide deck or browser-based presentation, not responsive site sections. |
| [AI Website Cloner Template](https://github.com/JCodesMore/ai-website-cloner-template) | [website-cloner](../.agents/skills/website-cloner/SKILL.md) | Recreating a supplied URL or screenshot in this app. |
| [Archify](https://github.com/tt-a1i/archify) | [archify](../.agents/skills/archify/SKILL.md) | An explicitly requested interactive diagram; verify the tool is present before claiming an Archify output. |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | [taste-skill](../.agents/skills/taste-skill/SKILL.md) | Public portfolio art direction, visual refresh, and polish. |
| [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) **(important)** | [ui-ux-pro-max](../.agents/skills/ui-ux-pro-max/SKILL.md) | Interface behavior, accessibility, responsive layout, and focused UX review, with the upstream searchable catalog bundled locally. |
| [ScrollMagic](https://github.com/janpaepke/ScrollMagic), [ScrollReveal](https://github.com/jlmakes/scrollreveal), [One Page Scroll](https://github.com/peachananr/onepage-scroll) | [scroll-interactions](../.agents/skills/scroll-interactions/SKILL.md) | Scroll-linked behavior and animation references. Use existing GSAP/Lenis integrations by default. |

## Routing notes

- For visible UI changes, start with [portfolio-design](../.agents/skills/portfolio-design/SKILL.md), which routes the request to the specific design skill above.
- For React implementation work, add `react-app-development` when the task changes React/Next.js code.
- Use `commander-cli` only for a CLI task; use `archify` only for diagram deliverables.
- Stitch MCP tools were not available when this catalog was set up. Check the active environment again on a Stitch-specific request.
- The upstream Scroll World workflow can invoke paid image/video services. The local skill defaults to existing/user-supplied assets and requires explicit go-ahead before billable generation.
- ScrollMagic, ScrollReveal, and One Page Scroll are references, not installed dependencies. Do not add them automatically.

Upstream repositories were inspected on 2026-11-06. For current APIs, licensing, or repository-specific procedures, consult the linked source when the matching skill is used.
