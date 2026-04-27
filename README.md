# LaunchKits Core

[![Built with LaunchKits](https://img.shields.io/badge/Built%20with-LaunchKits-10b981)](https://launchkits.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20DB-3ecf8e)](https://supabase.com)
[![Live Preview](https://img.shields.io/badge/Live%20Preview-launchkits.dev-5b5bd6)](https://launchkits.dev/cores/core)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fgyapaganda-a11y%2Flaunchkits-core)

**Free, open-source SaaS dashboard framework.** Auth, teams, RBAC, onboarding, notifications, command palette. Everything you need to start building -- nothing you don't.

Better than boilerplates that charge $200-500 for less.

## What's Included

- **Auth** -- Supabase SSR (login, signup, magic link, password reset, OAuth)
- **Organizations** -- Create, switch, and manage multiple orgs
- **Team Management** -- Invite members, assign roles (owner/admin/member), remove
- **RBAC** -- Role-based access control on API routes and pages
- **Onboarding** -- 3-step wizard (create org, invite team, configure settings)
- **Dashboard Shell** -- Responsive sidebar, frosted glass nav, mobile hamburger
- **Settings** -- Org profile, team management, billing placeholder
- **Activity Feed** -- Recent actions across the org, auto-logged
- **Notifications** -- In-app bell with badge count
- **Command Palette** -- Cmd+K search across all entities
- **Dark/Light Mode** -- Toggle with system preference detection
- **5 UI Components** -- StatusBadge, StatsGrid, DataTable, InlineForm, Toast
- **Module Architecture** -- Typed registry for dropping in paid or custom modules
- **Error Pages** -- Branded 404 and 500 pages
- **API Infrastructure** -- Rate limiting, error handling, typed responses

## Quick Start

```bash
git clone https://github.com/gyapaganda-a11y/launchkits-core.git my-app
cd my-app
npm install
cp .env.example .env.local
# Add your Supabase URL and anon key to .env.local
npm run dev
```

Open http://localhost:3000. You have a working authenticated dashboard.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **UI**: React 19, Tailwind CSS 4, Lucide Icons
- **Auth & DB**: Supabase (SSR auth, PostgreSQL, Row Level Security)
- **Email**: Resend (transactional email)
- **Language**: TypeScript 5

## Adding Modules

LaunchKits Core is designed to work with the [LaunchKits module ecosystem](https://launchkits.dev/tools). Modules are operational tools (CRM, Invoicing, Booking, etc.) that drop into the sidebar and integrate with the dashboard.

```bash
# Browse available modules
npm run add-module

# Or use the assembler to add modules to your project
npx launchkits-assembler --add crm,invoicing
```

Each module adds:
- Sidebar navigation entry
- Dashboard widget
- API routes
- Database tables (Supabase SQL)
- Email templates

No modules required. Core works perfectly standalone.

## Project Structure

```
src/
  app/
    (app)/              # Authenticated pages (dashboard, settings, admin)
    api/                # API routes (auth, org, notifications, activity)
    auth/               # Auth pages (login, signup, reset)
  components/
    shell/              # Dashboard shell (sidebar, module registry)
    ui/                 # Reusable UI components
    command-palette.tsx # Cmd+K search
    notifications.tsx   # Bell icon + dropdown
    activity-feed.tsx   # Recent actions widget
  lib/
    supabase.ts         # Supabase client
    api-handler.ts      # API route wrapper
    rate-limit.ts       # Rate limiter
    email.ts            # Resend email sender
sql/
  00-core.sql           # Users, orgs, memberships, invitations
```

## Environment Variables

```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
RESEND_API_KEY=your-resend-key
```

## License

MIT. Use it for anything. Remove the branding if you want. Keep it if you're cool.

---

**[LaunchKits](https://launchkits.dev)** -- Composable business operations. Own your stack.
