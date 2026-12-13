---
name: visual-design-vocabulary
description: Turn vague visual requests into clear, shared design direction using named styles from Design styles.pdf. Use when designing or implementing UI, visual assets, moodboards, or prompts and the intended aesthetic is ambiguous or needs translating into concrete choices.
---

# Visual Design Vocabulary

Use this skill to replace aesthetic guesswork with a small, explicit design brief. The source vocabulary is the repository-root `Design styles.pdf`, which describes each style through its intent, identifying elements (such as palette, typography, and layout), mood, and best-fit contexts.

## Resolve visual ambiguity before implementation

1. **Separate requirements from interpretation.** Capture what the user explicitly requested (product, audience, platform, content, function, references, constraints) and do not silently turn adjectives like “clean,” “modern,” “friendly,” or “premium” into a complete visual system.
2. **Check the project’s existing direction first.** For Daily Tracker, read `Rika Product Notes.md` and follow `daily-tracker-engineering` when available. Product notes and explicit user references take precedence over this vocabulary. Do not introduce visual choices that conflict with established product direction.
3. **Clarify only the decisions that matter.** If the intended look is still underspecified, ask a compact question with 2–4 distinct, named style directions and a plain-language one-line contrast for each. Ask the user to select one, combine them, or give a reference. Avoid a long questionnaire. If implementation workflow requires approval, do not treat a proposed direction or a clarification as approval to implement.
4. **Do not guess from a style name alone.** When recommending a style from the PDF, consult its entry for the actual origin/intent, core elements, and mood/use case. A name is a useful shorthand, not permission to apply every cliché associated with it.
5. **When the user has already made the direction clear, proceed.** Do not create needless friction by asking them to choose among styles they have already specified.

## Turn a style into a usable brief

After a direction is selected or clearly implied, express it in implementation-ready terms. State:

- **Style and role:** chosen style, what it should communicate, and which product/screen it applies to.
- **Visual ingredients:** palette and contrast; type character and hierarchy; composition, spacing, and density; shapes, borders, and surface treatment; imagery, iconography, and texture; motion only when relevant.
- **Intensity and boundaries:** what should be prominent, what should stay restrained, and which motifs to avoid. Do not assume a style means maximal decoration.
- **Product usability:** preserve readability, accessibility, information hierarchy, responsive behavior, and platform conventions. A visual style must not weaken the task the interface serves.
- **Consistency:** reuse existing tokens and components where appropriate; describe intentional exceptions rather than introducing accidental inconsistency.

Keep this brief proportionate to the task. For a small change, capture only the affected visual choices. For a broader redesign, make the direction explicit before implementing multiple screens.

## Combining styles

A hybrid should be deliberate, not a pile of references. Pick one **primary style** that controls the composition and overall visual system, then at most one **secondary influence** for a limited role (for example, typography, color, or illustration). Explain which elements come from each and what must not be mixed. If two directions would pull the design in incompatible ways, present them as separate options instead of blending them. The PDF explicitly encourages hybrids and generating several directions for the same concept to support clearer decisions.

## Style index from the PDF

Use these exact names to make recommendations and help users distinguish directions. Read the corresponding PDF entries for their defining characteristics rather than inventing traits from the label.

- Neoclassical; Baroque; Aurora; Ethereal; Filigree; Acanthus; Anthropomorphic; Pixel Art; Conceptual Sketch; Luxury Typography
- Japandi; Memphis; Bohemian; Shabby Chic; Farmhouse / Cottagecore; Victorian; Art Deco; Art Nouveau; Mystical Western; Kitsch
- Y2K; Bauhaus; Brutalism; Cybercore; Synthwave; Vaporwave; Pop Art; Bento Box; Graffiti; Tenebrism
- Gothic; Pointillism; Mixed Media; Steampunk; Kawaii; Coquette; Surrealism; Utilitarian; Mid-Century; Scrapbook
- Neo Frutiger Aero; Dark Magic Academia; Light Academia; Wabi Sabi; South West / Wild West; Nautical; Rebus; Glassmorphism; Modular Typography; Neo-Brutalism

## When comparing options

For an unclear brief, offer a few genuinely different options for the same product and content. Describe each in comparable terms (mood, palette/type/layout cues, and tradeoff) so the user can choose based on a concrete contrast, not a list of unexplained labels. Avoid presenting more options than needed or implying that an aesthetic is correct without user preference or product evidence.
