---
name: scroll-interactions
description: "Use when adding or reviewing scroll-triggered reveals, pinned sections, parallax, scroll-scrubbed motion, or page-by-page scrolling."
---

# Scroll interactions in this project

Use the three listed repositories as behavioral references, not as default dependencies. This project already has GSAP, Lenis, Three.js, and OGL; inspect existing integrations before adding any scroll behavior.

- Keep native document scrolling as the default. Use pinned or page-by-page scrolling only when the user requests it and it serves the content.
- Prefer one owner for scroll position and animation timing. Avoid stacking Lenis smoothing, independent wheel handlers, and multiple animation engines on the same page.
- Make scroll effects progressive enhancements: content remains readable without JavaScript, under reduced motion, and on touch devices. Provide a non-pinned path where a fixed sequence would obstruct normal scrolling.
- Use transforms/opacity for simple reveals; avoid layout-shifting animation. Keep focus order and browser navigation usable while content is pinned or animated.
- In React, scope animation setup to a client component, use the project's existing GSAP lifecycle conventions, and clean up triggers/listeners on unmount. Check hydration and mobile behavior.
- Check the current upstream version/API when details matter. ScrollMagic has distinct modern and legacy branches; ScrollReveal's repository is older and GPL-3.0; onepage-scroll is a jQuery plugin with a separate license. Do not copy implementation code or add these libraries without checking compatibility and licensing.

## References

- [ScrollMagic](https://github.com/janpaepke/ScrollMagic)
- [ScrollReveal](https://github.com/jlmakes/scrollreveal)
- [One Page Scroll](https://github.com/peachananr/onepage-scroll)
