# Lite LMS

Lite LMS is a student consultation app built with Next.js 16 App Router,
strict TypeScript and local Supabase. Students can register, sign in and
manage their own consultations on desktop or mobile. Admins have read-only
access to all bookings through the admin dashboard.

Supabase Auth handles email and password sessions. The app uses
`@supabase/ssr` and `@supabase/supabase-js` to access PostgreSQL as the
signed-in user. Next.js Route Handlers expose the same JSON endpoints to
the dashboards and the HTTP tests.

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

The two demo students use `LocalDemo-123!`. The demo admin uses `12345678`.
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

## Reviewer walkthrough

Start with **Sign up** using a new email address. The empty dashboard shows
what a new student sees. Sign out, then use the demo accounts to try the
remaining steps. You can use a second browser profile for the other student.

### Student dashboard

1. Sign in as `student1@example.com`. **My consultations** lists the latest
   scheduled date first. Filter by status or use the page controls to browse.
   The URL retains your current page and filter.
2. Select **Book consultation**. Enter a name and reason, select a teacher,
   then choose a date and an available 30-minute slot. Times use the browser's
   timezone. The picker shows the UTC offset to distinguish repeated times
   when clocks change.
3. Sign in as `student2@example.com` in the second profile. Check that the
   booking is absent from this student's list and the same teacher's reserved
   time is unavailable. Return to the first profile.
4. Choose **Reschedule** to see the current booking and change only its time.
   The Back link returns to the filtered list. If another student takes a slot
   while the form is open, choose a new time without retyping the details.
5. Choose **Cancel** and confirm. The slot becomes available again and the
   cancelled booking stays visible in your history.
6. Find the seeded **Review assignment feedback** booking under **Scheduled**.
   Once a booking ends, it is labelled **Incomplete** until you choose
   **Mark complete**. Use **Mark incomplete** to reopen it.

### Admin dashboard

Sign in as `admin@example.com` and open [All consultations](http://localhost:3000/admin).
The demo starts with eight bookings across two students. The Student column
shows the name entered on each booking. The account that created the booking
retains ownership regardless of the name entered.

Filter by status or browse ten bookings per page, latest scheduled date first.
To check updates, book or reschedule as a student in a separate browser profile
and refresh the admin page. Admins can review bookings but cannot change them.
The page and API both verify the admin role, and database policies restrict
writes to students managing their own bookings.

## Development commands

| Command                | Purpose                                                               |
| ---------------------- | --------------------------------------------------------------------- |
| `npm run check`        | Run the formatting check, lint, type check and unit tests             |
| `npm run format`       | Format application code and configuration with Prettier               |
| `npm run format:check` | Check formatting without writing files                                |
| `npm run lint`         | Run ESLint with Next.js and TypeScript rules                          |
| `npm run typecheck`    | Generate Next.js route types and run TypeScript without emitting code |
| `npm test`             | Run unit tests without a running server                               |
| `npm run test:api`     | Run HTTP integration tests against the local app and Supabase         |
| `npm run test:e2e`     | Run Playwright in Chromium against the local app and Supabase         |
| `npm run db:test`      | Run the pgTAP tests against local Supabase                            |
| `npm run db:types`     | Regenerate and format the public schema types from local Supabase     |
| `npm run build`        | Build the production app                                              |
| `npm start`            | Serve the production build after stopping the dev server              |

## Running integration and browser tests

With local Supabase running, stop the development server. Install the Chromium
binary once, then build and serve the app on the loopback address.

```sh
npx playwright install chromium
npm run build
npm start -- --hostname 127.0.0.1
```

Keep the server running on port 3000. From the project root in a second
terminal, run the suites in order on the original local demo fixtures.

```sh
npm run check
npm run db:test
npm run test:api
npm run test:e2e
```

The [HTTP tests](tests/api/consultations.test.ts) expect the local demo data,
`NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321` and Docker access to
`supabase_db_lite-lms`. They sign in as both students and the admin, exercise
all six endpoints and race simultaneous bookings. Run one suite at a time.

The [browser tests](tests/e2e/consultations.spec.ts) cover signup, login,
logout, booking changes, slot conflicts, role isolation and admin filtering.
They use separate browser sessions and UTC for deterministic slot selection.
The shared helper uses Docker and psql to create an elapsed booking, then
checks it through the app before the tests submit changes. Teardown removes
only the run's bookings and temporary signup. Neither suite resets the database.
The application uses only the signed-in caller's Supabase client.

If running a second local stack, set `TEST_APP_PORT` to that Next.js port and
`TEST_SUPABASE_PROJECT` to the matching local Supabase project ID in the test
terminal. The defaults are `3000` and `lite-lms`. Set the public URL and key
in that project's `.env.local` before building.

## Consultation API

Sign in through the app first. Requests use its session cookies. Send
same-origin writes with `Content-Type: application/json`.

| Method and path                       | Access  | Inputs and behaviour                                                                                     |
| ------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------- |
| `GET /api/teachers`                   | Student | Return teachers as `{ id, name }`                                                                        |
| `GET /api/teachers/{id}/availability` | Student | Supply `date=YYYY-MM-DD` and an IANA `timeZone`, such as `Australia/Sydney`, to get available UTC starts |
| `GET /api/consultations`              | Student | List the caller's bookings                                                                               |
| `POST /api/consultations`             | Student | Send `firstName`, `lastName`, `reason`, `teacherId` and `scheduledAt`. Returns 201                       |
| `PATCH /api/consultations/{id}`       | Owner   | Send either a new `scheduledAt` or one `status`. Use `scheduled` to reopen a completed booking           |
| `GET /api/admin/consultations`        | Admin   | List bookings across all students                                                                        |

For booking and rescheduling, use a future start from availability with
an explicit UTC offset or `Z`. Each successful write returns the updated
booking, including its teacher, status and lifecycle timestamps.

Both lists accept `page` (default 1), `pageSize` (default 10, maximum 50)
and an optional `status` of `scheduled`, `completed` or `cancelled`.
Bookings sort by scheduled start, latest first, then by descending ID.
Responses contain `{ data }` and the lists also include
`pagination: { page, pageSize, total }` for the selected filter.

Errors use `{ error: { code, message } }`. Invalid input returns 400, missing
sessions return 401 and forbidden roles or origins return 403. Missing and
inaccessible bookings have the same 404 response. On a 409 with
`SLOT_UNAVAILABLE`, refresh availability and choose another time.
`INVALID_TRANSITION` means the current booking state prevents that action.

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

### Student dashboard

Server pages verify the student role. The rescheduling page reads one
booking by both consultation ID and student ID, so a direct link works after
a reload. Interactive reads and writes use the API. TanStack Query separates
results by student and filters, then refreshes the list and availability
after a write. A booking with one teacher can affect the student's availability
with every other teacher.

Booking and rescheduling share a time picker. The browser updates available
actions as time passes. PostgreSQL checks the actual end time and confirms
the requested slot is still free before the app reports success.

### Booking and access rules

- New accounts get a student profile. Only a trusted database operation can
  assign an admin role. Row level security limits students to their bookings.
  Column grants restrict changes to the start time or status. The signed-in
  user owns the booking regardless of the name entered.
- Every booking starts on a UTC half-hour and lasts 30 minutes. Two partial
  unique indexes prevent double bookings for the student and the teacher,
  including simultaneous requests. A failed reschedule keeps the original slot.
- A student can mark a booking complete at or after its end time, or
  reopen it to mark it incomplete. Only scheduled bookings can move or be
  cancelled. Cancellation releases the slot and preserves a read-only record.
- The `get_available_slots` RPC takes a teacher ID, date and IANA timezone.
  It returns only available start times, including weekends and overnight.
  A private function checks other students' reservations without exposing
  their details. Filtering by local date accounts for daylight-saving changes.

After a migration, run `npm run db:types` and include the updated
[database types](src/types/database.types.ts) with the migration.

## Limitations and future improvements

- Teachers are seeded scheduling resources. Bookings are confirmed immediately
  and available around the clock. Teacher accounts, working hours and approvals
  would require additional availability rules.
- Fixed 30-minute slots make equal starts sufficient to detect conflicts.
  Variable durations would need a range-based overlap check.
- Cancelled bookings remain visible. Rescheduling updates the start time in
  place, so a full audit trail would require separate history records.
- Admins refresh to see changes from other sessions. Notifications and live
  updates are possible extensions.
- This submission targets local evaluation. A hosted release would need its
  own authentication settings, production data provisioning and CI/CD checks.

**Test environment** — Windows, Node.js 24.14.0, npm 11.9.0, Docker Engine
28.3.2 and Supabase CLI 3.6.0.
