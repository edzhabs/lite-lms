# Lite LMS

Lite LMS is a student consultation app built with Next.js 16 App Router,
strict TypeScript and local Supabase. Users can register, sign in and access
a protected landing page for their role. The database supports booking,
rescheduling, cancellation and completion. The consultation API and dashboard
lists are still to come.

## Run locally

Use Node.js 24, npm 11 and a running Docker engine with Linux containers.
The project pins the Supabase CLI as a development dependency. You can run
the app without a hosted Supabase account.

1. From the project root, install dependencies and start local Supabase.
   The first start downloads the Docker images.

   ```sh
   npm ci
   npx supabase start
   npx supabase status
   ```

2. Copy `.env.example` to `.env.local`. Match the two public settings to
   the local CLI output. Use only the publishable key in the app.

   | Variable                               | Local value                                      |
   | -------------------------------------- | ------------------------------------------------ |
   | `NEXT_PUBLIC_SUPABASE_URL`             | Project URL, normally `http://127.0.0.1:54321`   |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key beginning with `sb_publishable_` |

3. Run `npm run dev` and open [localhost:3000](http://localhost:3000).
   Sign in with a demo account below, or choose **Sign up** and enter an
   email address and a password of at least eight characters. Local Supabase
   confirms the email automatically and signs you in as a student.
   Restart the dev server after changing the environment file.

Stop Next.js with Ctrl+C and run `npx supabase stop` to stop the local stack.
If your stack was already running before the Auth settings changed, run
`npx supabase stop` followed by `npx supabase start` to load them.

## Local database and demo accounts

The first start of a fresh stack applies the [SQL migrations](supabase/migrations)
and [seed data](supabase/seed.sql). Only reset a disposable local database
if it predates the migrations or you need to restore the demo fixtures.
**This deletes existing local data.** Check that `npx supabase status` shows
the local project on port 54322 before running the reset.

```sh
npx supabase db reset
npm run db:test
```

All three fictional accounts use the local-only password `LocalDemo-123!`.
Never provision these accounts in a hosted environment.

| Email                  | Role    | Landing page | Database access after reset |
| ---------------------- | ------- | ------------ | --------------------------- |
| `student1@example.com` | Student | `/dashboard` | Five for Alex Taylor        |
| `student2@example.com` | Student | `/dashboard` | Three for Sam Lee           |
| `admin@example.com`    | Admin   | `/admin`     | All eight, read-only        |

To check permissions, sign in as a student and open `/admin`. You should
return to `/dashboard`. Sign out, then sign in as the admin and try the
reverse. While signed out, both pages redirect to `/login`.

The four teachers are scheduling resources without accounts. Fixture times
are relative to the reset, so a student can complete an elapsed booking
without waiting. The [pgTAP suites](supabase/tests/database) expect the local
fixtures and roll back their changes. Run them against a fresh demo database
if you've edited the sample bookings.

## Development commands

| Command                | Purpose                                                               |
| ---------------------- | --------------------------------------------------------------------- |
| `npm run check`        | Run the formatting check, lint, type check and unit tests             |
| `npm run format`       | Format application code and configuration with Prettier               |
| `npm run format:check` | Check formatting without writing files                                |
| `npm run lint`         | Run ESLint with Next.js and TypeScript rules                          |
| `npm run typecheck`    | Generate Next.js route types and run TypeScript without emitting code |
| `npm test`             | Run Vitest once                                                       |
| `npm run db:test`      | Run the pgTAP tests against local Supabase                            |
| `npm run db:types`     | Regenerate and format the public schema types from local Supabase     |
| `npm run build`        | Build the production app                                              |
| `npm start`            | Serve the production build after stopping the dev server              |

## Implementation notes

The [Supabase starter](https://github.com/vercel/next.js/tree/canary/examples/with-supabase)
provides the basis for separate browser and request-scoped server clients.

Local Supabase runs PostgreSQL 17, the Data API, Auth, Studio and an email inbox.
Storage, Realtime, Edge Functions and analytics are disabled to keep the local
stack small.

### Authentication

- The forms use React Hook Form and Zod. Same-origin POST requests go to
  `/api/auth/signup`, `/api/auth/login` and `/api/auth/logout`. The first two
  accept only `email` and `password` as JSON. Handlers return a destination
  or an error and keep session tokens out of the JSON response.
- Next.js Proxy refreshes cookies on page requests. Auth handlers manage
  their own cookies. The [server check](src/lib/auth/session.ts) verifies
  identity with `getClaims()` and reads the role from the protected profile.
  A missing profile denies access. Users cannot grant themselves admin
  access by changing their account metadata.
- Signing out ends the current session. A full page navigation clears
  in-memory state, and other open tabs recheck the session. Pages restored
  from browser history reload before the user can continue.
- Automatic email confirmation is a local testing choice. A hosted setup
  would need email verification and a corresponding confirmation flow.

### Booking and access rules

- New accounts get a student profile. Only a trusted database operation can
  assign an admin role. Row level security limits students to their bookings.
  Column grants restrict changes to the start time or status. The signed-in
  user owns the booking regardless of the name entered.
- Every booking starts on a UTC half-hour and lasts 30 minutes. Two partial
  unique indexes prevent double bookings for the student and the teacher,
  including simultaneous requests. A failed reschedule keeps the original slot.
- A student can mark a booking complete once its end time has passed, or
  reopen it to mark it incomplete. Only scheduled bookings can move or be
  cancelled. Cancellation releases the slot and preserves a read-only record.
- The `get_available_slots` RPC takes a teacher ID, date and IANA timezone.
  It returns only available start times, including weekends and overnight.
  A private function checks other students' reservations without exposing
  their details. Filtering by local date accounts for daylight-saving changes.

After a migration, run `npm run db:types` and include the updated
[database types](src/types/database.types.ts) with the migration.

**Test environment** — Windows, Node.js 24.14.0, npm 11.9.0, Docker Engine
28.3.2 and Supabase CLI 3.6.0.
