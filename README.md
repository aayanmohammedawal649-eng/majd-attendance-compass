# Majd Teachers Web

School attendance and communication platform for Majd International School.

## Stack

- GitHub for source control
- Vercel for hosting (TanStack Start + Nitro)
- Supabase for authentication, PostgreSQL, and storage

## Local development

Requirements: Node.js 22 and npm.

```sh
git clone https://github.com/aayanmohammedawal649-eng/majd-attendance-compass.git
cd majd-attendance-compass
npm install
cp .env.example .env
npm run dev
```

## Environment variables

Set these in your local `.env` file and in Vercel Project Settings → Environment Variables:

- `VITE_SUPABASE_URL`: Supabase project URL (public)
- `VITE_SUPABASE_PUBLISHABLE_KEY`: Supabase publishable key (public)
- `SUPABASE_URL`: same project URL for server-side requests
- `SUPABASE_PUBLISHABLE_KEY`: same publishable key for server-side requests

Never put a Supabase `service_role` or secret key in a `VITE_*` variable or browser code.

## Deployment

Import this GitHub repository into Vercel. Use the standard Vite build command `npm run build`; TanStack Start and Nitro provide the server output. Configure the environment variables above for Preview and Production deployments.

## Database

SQL migrations are maintained in `drizzle/migrations`. Apply them to the configured Supabase project in numerical order before using the application. Confirm the database schema and Row Level Security policies before adding real student or staff data.
