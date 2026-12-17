---
name: clinic-ui-preservation
description: Rules for wiring real data and behavior into the finished Stitch-designed, responsive Clinic Decision Memory UI without changing its look — view-models, forms, buttons, states, React Bits. Use whenever editing pages or components under src/app or src/components.
---

# UI preservation — Clinic Decision Memory

## Principle
The frontend is complete and approved. Implementation connects it to Supabase and OpenAI. Keep the visual design identical.

## Do
- Keep existing markup, Tailwind classes, design tokens from src/app/globals.css, spacing, typography, icons (@/components/ui/Icon), and responsive behavior (desktop sidebar, tablet collapsed sidebar, mobile bottom dock).
- Keep React Bits components in src/components/reactbits/ (Aurora, CountUp, SplitText, SpotlightCard, StarBorder) and their animations.
- Make presentational components accept props. Build view-models on the server with the SAME field names the components already use from src/data (e.g. tone, statusTone, segments with { mark, text }, chat answer parts with { cite }).
- Replace design-only controls with working ones without changing classes: Button renders <button type="button"> and auth pages use <Button href=...>; make them submit buttons or client handlers while keeping the same look.
- Put interactivity in small "use client" wrappers when the presentational component is a Server Component.
- Add loading, empty, error and success states using existing tokens and components (Badge, Card, StatusPage). Keep layout stable while loading.
- Keep the disclaimer footer and accessibility labels.

## Don't
- Don't redesign pages, swap component libraries, or add new CSS frameworks.
- Don't delete or rename existing components or React Bits files.
- Don't change routes or navigation structure.
- Don't leave sample data from src/data showing as if it were real once a route is wired; use it only as fallback/seed source or for the marketing page.

## Check
- Compare before/after at desktop, tablet and mobile widths for each wired route.
- Confirm links between patient tabs (overview, notes, memory, timeline, chat, follow-ups) still work with UUID ids.
