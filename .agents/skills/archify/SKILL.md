---
name: archify
description: "Use when the user asks for an interactive architecture, system, process, or data diagram using Archify."
---

# Archify diagrams

Use this when a diagram is part of the requested deliverable. First read the relevant project source and identify the audience and question the diagram should answer. Keep the diagram evidence-based and show actual components, data flows, decisions, and boundaries.

- For a simple diagram in project documentation, use Mermaid when it is sufficient and the user has not required Archify.
- When the user asks for Archify output, check whether its CLI/tooling is available and consult the current [Archify repository instructions](https://github.com/tt-a1i/archify). Do not claim an Archify render or validation passed unless the tool ran successfully.
- Do not install an external CLI or replace project dependencies as a side effect of an unrelated task. If the requested Archify workflow needs setup, keep it scoped to the diagram task and explain the required tool.
- For repository-backed diagrams, base labels and relationships on inspected source. Do not expose secrets, private values, or unsupported inferred behavior.
- Save a requested artifact in an appropriate docs location and state which source files or evidence it represents.
