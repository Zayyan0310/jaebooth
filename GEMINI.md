# TWOFRAME PROJECT RULES

You are developing TWOFRAME, a collaborative photobooth for long-distance couples.

## General rules
- Use React, TypeScript, and Vite.
- Use Tailwind CSS for styling.
- Use Motion for purposeful animations.
- Use Lucide React for icons.
- Use Supabase for cross-device session persistence.
- Use Canvas API for photo composition.

## Architecture
- Keep components modular.
- Separate UI from business logic.
- Use reusable hooks.
- Keep API and database operations in service modules.
- Use TypeScript types.
- Avoid unnecessary dependencies.
- Never duplicate existing functionality.

## Design
- Follow the twoframe-design-quality skill.
- Maintain the romantic editorial art direction.
- Use responsive mobile-first layouts.
- Avoid generic AI-generated interfaces.

## Functionality
- Every visible button must work.
- Camera permissions must be handled.
- Camera streams must be cleaned up.
- Photos must persist across devices.
- Invitation tokens must be validated.
- Photo exports must have correct dimensions.

## Security
- Never expose Supabase service-role keys.
- Use private photo storage.
- Validate uploaded files.
- Use Row Level Security.
- Do not trust client-provided participant IDs without authorization.

## Development workflow
- Work in small phases.
- Inspect existing files before modifying them.
- Preserve working functionality.
- Run relevant tests after changes.
- Fix errors before moving forward.
- Never claim a feature works without testing it.