# LocalLink Karnataka

## What it is
A web app (PWA, mobile-first) that connects volunteers with small community-run
cultural festivals and events in Karnataka. Hosts (temple trusts, samithis, NSS
units, NGOs) post events and recruit volunteers. Volunteers sign up for roles,
check in via QR, and earn verifiable certificates based on measured hours.

## Tech stack
Next.js (App Router, TypeScript), Tailwind CSS, shadcn/ui, Lucide icons,
Supabase (Postgres, Auth, Storage). Deploy target: Vercel.

## Core rules
- Volunteer hours are computed from check-in/check-out timestamps approved by
  the host. Never typed in by the user.
- Events from unverified hosts default to status "pending" until an admin approves.
- Every event has a trust_level and optional source_url, shown as badges in the UI.
- Certificates have a unique ID and a public /verify/[id] page.
- Never hardcode secrets. Use environment variables. Provide .env.example.
- No fake or invented data. Seed data must be real, with source links.

## Design direction
Warm, editorial, trustworthy. Not a startup template.
- Background: #FAF7F2 (warm off-white). Text: #1F1A17.
- Primary: deep maroon #7A1F2B. Accent: turmeric #D99A1E.
- Headings: a serif (Fraunces or Playfair Display). Body: Inter.
- Lucide icons only. No emojis in the UI.
- Generous spacing, subtle borders, soft shadows, 12px radius.
- Mobile-first. Must look good at 375px width.
- Kannada supported via Noto Sans Kannada.

## Pages (build in stages, not all at once)
Home, Explore (list + map toggle), Event detail, Login/Signup,
Volunteer dashboard, Host dashboard, Admin approvals, Verify certificate.

## Working style
Build one stage at a time. After each stage, explain what changed and how to
test it. Do not start the next stage until told.