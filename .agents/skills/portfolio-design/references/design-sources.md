# Design source routing

This guide records how upstream design repositories inform this portfolio. The local skill instructions are project-specific adaptations. The UI/UX Pro Max search script, data catalogs, and focused references are bundled under its local skill with the upstream MIT license; other sources are referenced without importing their frameworks or runtimes. Upstream projects can change, so consult their linked repository when a task depends on a current implementation detail. Sources checked 2026-11-06. See [the full project skill catalog](../../../../docs/AGENT_SKILLS.md) for all requested repositories.

## Ant Design

Repository: <https://github.com/ant-design/ant-design>

Use it as a design-system and interaction reference, especially for admin forms, status feedback, navigation, and data-heavy workflows. The useful principles are natural user expectations, certainty about state and next actions, meaningful hierarchy, and patterns that can grow consistently.

Project fit: the repository is an existing React design system, but this project does not use the `antd` package. Apply its clarity and interaction principles through the current components and CSS. Do not copy its blue enterprise visual theme or add the library without an explicit product/implementation decision.

Useful upstream references: <https://github.com/ant-design/ant-design/blob/master/DESIGN.md> and <https://github.com/ant-design/ant-design/blob/master/docs/spec/values.en-US.md>.

## Taste Skill

Repository: <https://github.com/Leonxlnx/taste-skill>

Use for public-facing pages, art direction, redesign, and visual polish. Start from an idea grounded in the subject, then make intentional choices about composition, typography, color, imagery, and page rhythm. Avoid default template patterns and decorative effects that do not support the content.

Project fit: derive the visual idea from this portfolio and its real artwork. Keep the established ivory, wine, cherry, blush, Newsreader, and Manrope system unless the user requests a new direction. Do not source personal-looking photos or present illustrative artwork as real work without verification.

Useful upstream entry: <https://github.com/Leonxlnx/taste-skill/blob/main/skills/taste-skill/SKILL.md>. The local adaptation intentionally does not import the upstream asset library or fixed layout rules that conflict with this portfolio.

## Hallmark

Repository: <https://github.com/Nutlope/hallmark>

Use when the user explicitly names Hallmark or asks for a Hallmark-style critique of a new or changed screen. Apply its useful anti-template checks—specific direction, coherent tokens, visible focus, reduced-motion support, and no fabricated metrics—without treating every upstream “floor” as a project-wide rule.

Project fit: `docs/DESIGN.md`, the existing page, verified portfolio content, and the user's request remain authoritative. Do not add Hallmark stamps, scripts, tokens, or visual restrictions to unrelated pages.

## Google Stitch Skills

Repository: <https://github.com/google-labs-code/stitch-skills>

Use only for a Stitch-specific task, such as working from Stitch screens, extracting a design system, or moving code into a Stitch project. The upstream workflows depend on the Stitch MCP server. Check tool availability first; when it is absent, work only from files or exports the user supplied and do not claim that a remote Stitch project was changed.

Project fit: map Stitch output into the existing Next.js, React, TypeScript, and CSS conventions. Keep `docs/DESIGN.md` as the source of truth unless the user explicitly requests a visual-direction change.

## Scroll World

Repository: <https://github.com/oso95/scroll-world>

Use only when the user asks for an immersive scroll-driven 3D world or cinematic camera journey. Its upstream workflow can generate paid media through external services; the local skill uses existing assets and installed project libraries by default. Any paid generation or external asset workflow must be expressly requested.

Project fit: the current site is an editorial portfolio with a lanyard hero. Do not turn the whole portfolio into a branded diorama as a default polish choice. Build an isolated experience and preserve readable content, touch/keyboard operation, reduced motion, and a non-WebGL fallback.

## Scroll Interaction References

Repositories: <https://github.com/janpaepke/ScrollMagic>, <https://github.com/jlmakes/scrollreveal>, and <https://github.com/peachananr/onepage-scroll>.

Use these as references for trigger timing, reveal sequencing, and section progression when the user asks for scroll behavior. They are not installed project dependencies. This app already uses GSAP and Lenis, so adapt the desired behavior to its current integration; do not add the jQuery-based onepage-scroll plugin or duplicate animation systems by default.

## UI/UX Pro Max

Repository: <https://github.com/nextlevelbuilder/ui-ux-pro-max-skill>

Use for structured UI/UX decisions: choosing patterns for the product and audience, reviewing accessibility and interaction states, and applying stack-aware implementation guidance. For a broad new page, use its design-system thinking; for a small fix, focus on the relevant UX or component concern rather than regenerating the whole system.

Project fit: infer the stack from this repository before applying implementation advice. Keep Next.js, React, TypeScript, and the existing CSS approach. The upstream search script, data catalogs, and focused references are bundled in `.agents/skills/ui-ux-pro-max/`; use the local skill's query contract and treat catalog results as recommendations to verify against this project.

Useful upstream entry: <https://github.com/nextlevelbuilder/ui-ux-pro-max-skill>.

## Frontend Slides

Repository: <https://github.com/zarazhangrui/frontend-slides>

Use only when the user asks for a presentation or slide deck. Its visual exploration, clear slide narrative, and presentation-specific stage behavior can guide that deliverable.

Project fit: do not apply the fixed 16:9 stage or non-reflowing slide layout to the responsive portfolio website. Build within this project if the user wants a deck embedded in the site; use the requested output format if they want a standalone presentation.

Useful upstream entry: <https://github.com/zarazhangrui/frontend-slides/blob/main/SKILL.md>.

## AI Website Cloner Template

Repository: <https://github.com/JCodesMore/ai-website-cloner-template>

Use when the user supplies a website URL or screenshots and asks to recreate or closely match them. Inspect the full page at relevant viewport widths, scroll and exercise meaningful interactions, map visible assets and states, then build editable local components.

Project fit: preserve existing routes and shared styles, and implement in this repository's Next.js architecture. Treat the source as reference material; do not replace the app with the template or import its dependencies and scripts as a shortcut.

Useful upstream entry: <https://github.com/JCodesMore/ai-website-cloner-template/blob/master/.agents/skills/clone-website/SKILL.md>.
