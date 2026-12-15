# Working on the lite LMS

Build a small consultation booking app for a technical assessment. Prioritise
correct workflows, enforced permissions, readable code and easy local setup.
This repository starts with planning documents. A plan is not evidence that a
feature exists.

## Start here

1. Read [the build plan](docs/README.md) and [product rules](docs/requirements.md).
2. Read [the architecture](docs/architecture.md) and the relevant phase file
   linked from the plan. Check the actual files and existing changes before editing.
3. Follow the user's requested scope. For a general request to continue the
   build, resume the first unfinished phase whose prerequisites are satisfied.
   If asked for a single phase, finish and verify that phase. For planning or
   discussion, leave implementation alone.
4. Keep changes focused. Preserve unrelated work and the assessment brief.
   If the user changes a decision, update the relevant rule and affected
   phase instructions together. Flag any impact on a required deliverable.
5. Run the phase checks. Record progress in [the build plan](docs/README.md)
   with the actual checks, results and any remaining blocker. Never mark a
   phase complete based only on code being present. Report skipped checks.

## Code conventions

- Use Next.js 16 App Router, strict TypeScript, npm and Supabase. Use Route
  Handlers for application APIs. Keep any starter auth actions confined to auth.
- Keep HTTP concerns in routes, reusable rules in the consultation feature,
  and database guarantees in versioned SQL migrations. Prefer a direct typed
  query to an extra pass-through class. Extract shared logic when it earns reuse.
- Use descriptive verbs for functions, `is`/`has`/`can` for booleans,
  camelCase for TypeScript values, PascalCase for components and types,
  kebab-case for ordinary files, and snake_case for SQL. Follow framework
  file conventions. Use the same domain names across layers.
- Prefer small functions, early returns and inferred types. Validate untrusted
  input at the boundary. Generate database types from the local schema.
- Use short JSDoc or SQL comments for non-obvious rules, permissions and
  trade-offs. Skip comments that repeat names or types.
- Prefer existing dependencies and components. Add a package only for a
  concrete need. Test business rules and denied operations alongside features.

## Boundaries

- Verify the signed-in identity on the server. Derive ownership and roles
  from trusted data. Keep RLS enabled and test access through Supabase directly.
- Keep secrets out of source, logs and client bundles. Use local fixtures
  for testing. Verify the target is a disposable local database before a reset.
- Keep teachers as seeded records. No teacher login, approval queue, operating
  hours, deployment or CI/CD in the assessment build.
- Preserve `AGENTS.md` and `docs/` when scaffolding. Never overwrite existing
  work to make a starter fit. Leave a concise handoff with what changed, what
  passed and what remains.
