---
name: stitch-design
description: "Use when the user asks to work with Google Stitch screens, design systems, prompt workflows, or an export between this codebase and Stitch."
---

# Google Stitch workflows

The upstream Stitch Skills are designed around the Stitch MCP server. Check the currently available tools before attempting a Stitch operation. If Stitch is unavailable, work only from supplied screenshots, HTML, or design files and state which remote operation could not be performed; never pretend an upload or project edit succeeded.

## Apply Stitch output to this project

- Treat Stitch screenshots and generated code as design references. Inspect the requested screen and current route, then implement editable components in the existing Next.js App Router, React, TypeScript, and CSS conventions.
- Read `docs/DESIGN.md` before changing shared tokens. Preserve its visual direction unless the user asks to change it.
- Do not import a generated framework, Tailwind, shadcn, or a new dependency merely because a Stitch skill uses it.
- Check responsive states, keyboard focus, touch behavior, and reduced motion for any implemented interaction.

## Move project code into Stitch

Only extract and upload project material when the user explicitly requests that transfer. Prefer a scoped route or screen, avoid secrets and private admin data, and verify the destination project before writing to it.

## Reference

- [Google Stitch Skills](https://github.com/google-labs-code/stitch-skills)
- [Google Stitch](https://stitch.withgoogle.com/)
