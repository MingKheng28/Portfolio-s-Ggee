# Project agent guidance

At the start of each request, read this file and [the project skill catalog](docs/AGENT_SKILLS.md), then select only the skill(s) that match the task. The skills in `.agents/skills/` are project-local and available for automatic selection. Do not load every skill for every request.

First classify whether the task affects a user-visible interface: the public portfolio, project pages, admin screens, interaction states, responsive behavior, accessibility, a supplied website reference, or a presentation deck.

When it does, read [the portfolio design skill](.agents/skills/portfolio-design/SKILL.md) and select only the guidance that fits the request. Follow its project-specific routing and read the relevant source entry when needed.

For backend, data, database, API, or infrastructure work with no visible UI impact, do not apply design guidance or expand the change into a redesign. If backend work changes visible states or flows, apply the relevant UX guidance to those parts.

Treat [docs/DESIGN.md](docs/DESIGN.md) as the current visual direction and [README.md](README.md) as the source for project structure and verified-content rules.
