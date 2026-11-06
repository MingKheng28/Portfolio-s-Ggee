# Design source routing

This guide records how the requested upstream repositories inform this portfolio. These are concise, project-specific adaptations, not vendored copies of upstream skills, scripts, components, or dependencies. The upstream projects can change; consult their linked repository when a task depends on a current implementation detail. Sources checked 2026-11-05.

## Ant Design

Repository: <https://github.com/ant-design/ant-design>

Use it as a design-system and interaction reference, especially for admin forms, status feedback, navigation, and data-heavy workflows. The useful principles are natural user expectations, certainty about state and next actions, meaningful hierarchy, and patterns that can grow consistently.

Project fit: the repository is an existing React design system, but this project does not use the `antd` package. Apply its clarity and interaction principles through the current components and CSS. Do not copy its blue enterprise visual theme or add the library without an explicit product/implementation decision.

Useful upstream references: <https://github.com/ant-design/ant-design/blob/master/DESIGN.md> and <https://github.com/ant-design/ant-design/blob/master/docs/spec/values.en-US.md>.

## Taste Skill

Repository: <https://github.com/Leonxlnx/taste-skill>

Use for public-facing pages, art direction, redesign, and visual polish. Start from an idea grounded in the subject, then make intentional choices about composition, typography, color, imagery, and page rhythm. Avoid default template patterns and decorative effects that do not support the content.

Project fit: derive the visual idea from this portfolio and its real artwork. Keep the established ivory, wine, cherry, blush, Newsreader, and Manrope system unless the user requests a new direction. Do not source personal-looking photos or present illustrative artwork as real work without verification.

Useful upstream entry: <https://github.com/Leonxlnx/taste-skill/blob/main/skills/taste-skill/SKILL.md>.

## UI/UX Pro Max

Repository: <https://github.com/nextlevelbuilder/ui-ux-pro-max-skill>

Use for structured UI/UX decisions: choosing patterns for the product and audience, reviewing accessibility and interaction states, and applying stack-aware implementation guidance. For a broad new page, use its design-system thinking; for a small fix, focus on the relevant UX or component concern rather than regenerating the whole system.

Project fit: infer the stack from this repository before applying implementation advice. Keep Next.js, React, TypeScript, and the existing CSS approach. The upstream searchable catalog and CLI are not installed here.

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
