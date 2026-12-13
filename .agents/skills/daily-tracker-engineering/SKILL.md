---
name: daily-tracker-engineering
description: Apply the Daily Tracker project's preferred planning, modular architecture, cross-client API, design, documentation, and validation workflow when implementing or reviewing changes in this repository.
---

# Daily Tracker Engineering Workflow

Use this skill for implementation, architecture, UX, API, and documentation work in the Daily Tracker repository.

## Work in the user's style

- Work deliberately and incrementally. Respect the existing project structure and make focused changes rather than broad rewrites.
- Before implementing a new feature, inspect relevant files, outline the planned scope and important choices, and request the user's approval. Do not start implementation until approval is clear. Treat clarifications as answers to open design questions, not automatically as approval unless they clearly authorize proceeding.
- Do not invent product rules. The app tracks daily activities and consistency, but ask for the user's intended nuances before implementing activity models, scoring, streaks, or validation behavior.
- After completing the requested step, summarize what is ready and let the user direct the next step. Do not expand into unrelated features.

## Repository structure and architecture

- Keep the web client in `react-web-app/`, the mobile client in `react-native-app/`, and the shared Express API in `express-server/`, all in this repository.
- Preserve modular boundaries. Organize server functionality by feature, keep infrastructure and middleware separate, and isolate client API/auth state by feature or domain.
- Treat the Express API as the shared backend-for-frontend boundary. Keep resource semantics and response contracts consistent between clients. Document intentional client-specific behavior, such as differing secure refresh-token transport.
- Check current code and docs before assuming implementation details; evolve the established patterns without needlessly replacing them.

## UX and visual language

- Keep interfaces modern, minimal, consistent across screens, and responsive to platform conventions.
- Prefer a coherent type scale and contemporary typography. Use grayscale from white/gray through charcoal/black, with Spotify green as the accent.
- Treat `Rika Product Notes.md` as authoritative for product behavior and art direction. Follow its warm off-white, lavender and rose palette, generous whitespace, bold type contrast, 10px corners, and bright launch background; keep mobile interaction patterns native.
- Do not add dashboards, streak pressure, daily adherence counters, guilt copy, or invented habit/scoring behavior when the product notes forbid them.

## Documentation and skills maintenance

- Keep publishable project documentation in `docs/`. Update relevant docs alongside changes to setup, API contracts, security, architecture, and user-visible behavior.
- Keep this skill current as the user makes new product, architecture, design, or workflow decisions. Update only the relevant guidance; do not encode temporary implementation details as permanent preferences.
- Check `.agents/skills/` for other relevant project skills before working, and follow them when applicable.

## Validation, security, and Git

- Follow secure defaults and existing best practices. Never commit secrets or log credentials/tokens.
- Validate the narrowest affected surface first, then broader checks when practical. Do not claim tests passed unless they ran successfully. Clearly state when dependency setup, external services, databases, or environment constraints prevented validation; honor explicit requests not to test unavailable services.
- Do not commit, create branches, or push unless explicitly requested. When asked to push, use focused minimal commits and provide detailed release notes for app releases.
