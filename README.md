# Lite LMS

Lite LMS is a student consultation app built with Next.js 16 App Router,
strict TypeScript and local Supabase. This foundation includes a preview
page that checks Supabase Auth and lets you retry the connection. Student
accounts, consultations and the admin view are planned in the
[build plan](docs/README.md).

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
   Look for **Supabase Auth online**. If Auth is unreachable, check Docker
   and `npx supabase status`, then select **Recheck**. Restart the dev server
   after changing the environment file.

Stop Next.js with Ctrl+C and run `npx supabase stop` to stop the local stack.
The local configuration uses PostgreSQL 17. A missing `seed.sql` notice is
expected until the database phase adds fixtures.

## Development commands

| Command                | Purpose                                                               |
| ---------------------- | --------------------------------------------------------------------- |
| `npm run check`        | Run the formatting check, lint, type check and unit tests             |
| `npm run format`       | Format application code and configuration with Prettier               |
| `npm run format:check` | Check formatting without writing files                                |
| `npm run lint`         | Run ESLint with Next.js and TypeScript rules                          |
| `npm run typecheck`    | Generate Next.js route types and run TypeScript without emitting code |
| `npm test`             | Run Vitest once                                                       |
| `npm run build`        | Build the production app                                              |
| `npm start`            | Serve the production build after stopping the dev server              |

## Implementation notes

The [Supabase starter](https://github.com/vercel/next.js/tree/canary/examples/with-supabase)
provides the basis for separate browser and request-scoped server clients.
Next.js Proxy forwards refreshed cookies and cache headers. Protected routes
will still need to verify the caller and enforce permissions. The preview's
health check only confirms that the Auth service responds.

Local Supabase runs the database, Data API, Auth, Studio and email inbox.
Storage, Realtime, Edge Functions and analytics are disabled to keep the local
stack small. Database access will use explicit grants on new public tables.

See the [product rules](docs/requirements.md) and
[architecture guide](docs/architecture.md) for the booking assumptions and
access model.

**Test environment** — Windows, Node.js 24.14.0, npm 11.9.0, Docker Engine
28.3.2 and Supabase CLI 3.6.0.
