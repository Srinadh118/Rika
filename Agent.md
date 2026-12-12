# Agent Guidelines

## Project scope and tech stack

- Use React for the web frontend, React Native for the mobile app, and Express for the backend.
- This repository contains three coordinated parts: a React web application, a React Native mobile application, and an Express server. Both applications use the same backend server.
- Keep the web app, mobile app, and server in their existing separate folders within this single repository. Do not split them into separate repositories.

## Architecture and API

- Maintain a modular architecture throughout the codebase, with clear boundaries between features and application layers.
- Keep the server API contract consistent and shared by both web and mobile clients. Document contract changes and account for both clients when updating endpoints or response shapes.
- Follow established coding, testing, security, and architecture best practices, and stay consistent with patterns already used in the project.

## Design system

- Aim for a modern, minimal, modular interface that feels consistent across screens and pages.
- Use a coherent type scale and modern themed fonts consistently.
- Use a grayscale palette from gray to black and white to gray, with Spotify green as the accent color.

## Skills

- Check for and use relevant skills in the repository's `/skills` folder when working on tasks.

## Feature workflow

- Before implementing any new feature, prepare a plan and request approval. Do not begin implementation until approval is given.

## Documentation

- Keep project documentation in the repository's `/docs` folder.
- Create or update documentation as the project evolves, keeping it suitable for later publication as a documentation site.

## GitHub and releases

- Push changes to GitHub when requested, using minimal, focused commits.
- Prepare detailed release notes for app releases, describing user-facing changes and any relevant upgrade or compatibility notes.
