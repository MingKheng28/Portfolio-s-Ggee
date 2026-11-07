---
name: react-app-development
description: "Use when implementing or debugging React UI, state, hooks, rendering, hydration, or server/client boundaries in this Next.js portfolio."
---

# React application development

Use this skill for application code in this repository. The upstream React repository also contains internal contributor skills for maintaining React itself; those workflows do not apply to this portfolio.

## Project constraints

- Read `README.md`, inspect the route/component being changed, and use the installed versions in `package.json` and `pnpm-lock.yaml` as the API boundary. This project currently uses Next.js App Router, React 19, TypeScript, and CSS.
- Keep components server-rendered by default. Add `"use client"` only where browser state, effects, event handlers, or client-only libraries require it.
- Keep browser-only APIs out of server render paths. Initialize them after mount or through an existing client-only boundary, and clean up listeners, observers, animation contexts, and timers when the component unmounts.
- Prefer React state and declarative rendering over direct DOM mutation. Preserve stable keys, semantic HTML, and the existing data flow.
- Check the installed React/Next version before using newer or experimental APIs. Use the official React docs or source when behavior is version-sensitive.
- Do not add a component framework, Tailwind, or another state/animation package as a shortcut. Follow the project's existing CSS and component patterns.

## References

- [React repository](https://github.com/react/react)
- [React documentation](https://react.dev/)
- [Project structure and verified-content rules](../../../README.md)
