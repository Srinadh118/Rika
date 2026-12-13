# Agent Guidelines

## Project scope and tech stack

- Use React for the web frontend, React Native for the mobile app, and Express for the backend.
- This repository contains three coordinated parts: a React web application, a React Native mobile application, and an Express server. Both applications use the same backend server.
- Keep the web app, mobile app, and server in their existing separate folders within this single repository. Do not split them into separate repositories.

## Product requirements

- Treat [`Rika Product Notes.md`](Rika%20Product%20Notes.md) as the product reference throughout planning, implementation, and review.
- Preserve decisions marked as locked in the notes unless the user explicitly changes them. The notes currently have no outstanding open questions; items deferred to real usage are intentional, not blockers.
- When implementation details are not covered by the notes, ask the user before making product-level assumptions and update the notes or project documentation when decisions are made.

## Architecture and API

- Maintain a modular architecture throughout the codebase, with clear boundaries between features and application layers.
- Keep the server API contract consistent and shared by both web and mobile clients. Document contract changes and account for both clients when updating endpoints or response shapes.
- Follow established coding, testing, security, and architecture best practices, and stay consistent with patterns already used in the project.

## Design system

- Follow the product's art direction in `Rika Product Notes.md`: bright, bold interfaces on a warm off-white, lavender (`#c4a7e7`) and rose (`#ebbcba`) accents, 10px corners, generous spacing, and deliberate type contrast. Do not use dark backgrounds at launch.
- Keep screens modern, minimal, modular, and consistent across web and mobile while respecting each platform's interaction patterns.
- The product notes are authoritative if their art direction conflicts with earlier generic palette guidance.

## Skills

- Check for and use relevant project skills in `.agents/skills/` when working on tasks; also check `/skills` if that folder exists.

## Feature workflow

- Before implementing any new feature, prepare a plan and request approval. Do not begin implementation until approval is given.

## Documentation

- Keep project documentation in the repository's `/docs` folder.
- Create or update documentation as the project evolves, keeping it suitable for later publication as a documentation site.

## GitHub and releases

- Push changes to GitHub when requested, using minimal, focused commits.
- Prepare detailed release notes for app releases, describing user-facing changes and any relevant upgrade or compatibility notes.
