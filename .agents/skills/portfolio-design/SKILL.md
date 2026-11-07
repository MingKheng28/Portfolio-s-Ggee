---
name: portfolio-design
description: Route design and frontend work in this portfolio to project-specific guidance for public pages, admin UX, accessibility, reference-site recreation, or web presentations.
---

# Portfolio design skill

Use this skill for requests that change or review the public portfolio, project pages, admin UI, visual direction, interaction, responsive behavior, accessibility, reference-site recreation, or a web presentation. For each request, choose the smallest useful method below; combine methods only when the work genuinely spans them.

## Workflow

1. Read `docs/DESIGN.md`, then inspect the target route, component, styles, and relevant project code before deciding what to change. Use `README.md` for project boundaries and verified-content rules.
2. Route the request using [the design-source guide](references/design-sources.md). A named source or style preference from the user takes priority. Otherwise choose one primary source and, at most, one complementary source.
3. For new or redesigned UI, establish a clear concept tied to the portfolio's content before implementation. Preserve the current visual direction unless the user asks to change it. Make the smallest coherent changes that achieve the requested result.
4. Implement within the existing Next.js App Router, React, TypeScript, and CSS conventions. Do not introduce Ant Design, Tailwind, another framework, or new design dependencies just because a reference source uses them.
5. Keep the experience readable in Vietnamese and usable by keyboard and touch. Preserve visible focus, responsive layouts, meaningful loading/empty/error states where relevant, and `prefers-reduced-motion` behavior for animation.
6. Do not invent personal details, project results, clients, or image provenance. Keep decorative art distinct from evidence of real work.

## Route by request

- **Public portfolio design, visual refresh, or “make this feel less generic”:** use the local Taste Skill adaptation for art direction. Keep `docs/DESIGN.md` and verified portfolio content as the project authority. Use Hallmark only when the user names it or asks for that specific design audit.
- **UX/accessibility review, component behavior, or a narrowly scoped UI fix:** use the local UI/UX Pro Max adaptation. Add Ant Design principles for admin workflows or dense forms where clear state, predictable behavior, and reusable patterns matter.
- **Admin CRUD, project management, or other operational screens:** use Ant Design as a source of interaction and system principles, with UI/UX Pro Max for the specific UX or accessibility concern. Preserve this project's own look and existing component stack.
- **Rebuild from a supplied URL or screenshot:** use the local website-cloner workflow to observe the source's hierarchy, responsive states, assets, and interactions before building. Implement in this repository's routes and conventions; do not replace unrelated pages or swap the project's stack.
- **Stitch project, screen, or export:** use the Stitch workflow only when the user asks for a Stitch operation or supplies Stitch output. Check that Stitch tools are available before attempting server operations.
- **Scroll-driven 3D world or cinematic flight:** use `scroll-world` only when the user asks for that experience. It is an intentional page-level direction, not the default portfolio motion style.
- **Scroll-linked animation or reveal behavior:** use `scroll-interactions`; keep implementation on the project's installed GSAP/Lenis/Three.js/OGL stack unless the user asks to change it.
- **Slides or an actual presentation deck:** use Frontend Slides for deck composition and slide behavior. Its fixed 16:9 stage applies to decks only, never to responsive portfolio pages.

If a request is purely backend or data work and has no visible UX consequence, do not force one of these design modes. When a user explicitly requests a source or direction, follow it within the project's constraints.
