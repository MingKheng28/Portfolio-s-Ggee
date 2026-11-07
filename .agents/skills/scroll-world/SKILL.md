---
name: scroll-world
description: "Use when the user explicitly asks for an immersive 3D world, scroll-scrubbed camera journey, or cinematic landing experience."
---

# Scroll World for this portfolio

This is an opt-in art direction. Do not turn the personal portfolio into a diorama or replace its current hero just to add motion. Start from the user's requested story and the actual portfolio content.

## Plan and implement

- Read `docs/DESIGN.md` and inspect the current route, hero, and scroll/motion integration before choosing a shape. Keep the current pages and content intact unless the request explicitly replaces them.
- Map the requested story into a small set of meaningful scenes. A scene must help explain real portfolio work or the user's requested subject; do not invent clients, outcomes, or project claims.
- Use the libraries already present in this project when they fit: GSAP, Lenis, Three.js, or OGL. Inspect existing wrappers and lifecycle behavior before adding another scroll loop or renderer.
- Keep the narrative and important controls available as ordinary HTML. Provide a static or lightweight fallback when WebGL/video is unavailable, and keep the page usable on mobile, by keyboard, and with `prefers-reduced-motion` enabled.
- Avoid work during server rendering. Load browser-only rendering at a client boundary, cap quality for small/low-power devices, and dispose GPU, video, and event resources on cleanup.
- For a pre-rendered video chain, design scene transitions so adjacent clips meet without a visual jump and keep the text/content understandable when video is paused or skipped.

## External media and cost

The upstream skill may call external image/video generators and billable services. This local adaptation does not authorize those calls. Use existing or user-supplied assets by default. Before starting a paid generation or uploading private project material, explain the exact service/action and get the user's explicit go-ahead.

## Reference

- [Scroll World skill source](https://github.com/oso95/scroll-world)
