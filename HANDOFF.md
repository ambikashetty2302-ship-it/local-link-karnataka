I'm continuing a project from a previous conversation. Please read this fully, then pick up where we left off.

## Who I am and the situation
I'm a student on a small team building a project for an event/hackathon with mentors. The assigned problem statement is fixed and can't be changed: "Local Event & Festival Information Aggregator App."

Our concept: an app and website that brings local festivals, cultural programmes, traditional celebrations and community events onto one platform, helps people discover nearby events, lets them join as volunteers, keeps cultural traditions alive, and collaborates with organizers by providing volunteer support and promoting their events.

Our first prototype (a single index.html built with Google Antigravity) was rejected by mentors: fake data, localStorage only (no real backend), keyword-matching AI bot that didn't work well, forgeable certificates, generic template look. We decided to REBUILD FROM SCRATCH, using Antigravity again, prompt by prompt.

## The reframe (our pitch)
Don't pitch "aggregator" (crowded: BookMyShow, Insider, Google). Pitch:
"Hyperlocal cultural events in Karnataka (Bhoota Kola, village jathres, Karaga samithis) are invisible online and chronically short of volunteers. We are the volunteer-and-discovery layer for small, community-run celebrations."
Users: samithi/temple organizers, and students who need verified volunteering hours (NSS, college service hours). Be honest about limits of verification; mentors respect that.

## Tech stack
Next.js (App Router, TypeScript), Tailwind, shadcn/ui, Lucide icons, Supabase (Postgres + Auth + Storage), Gemini or Claude API for the AI guide (server route, tool calling), server-generated PDF certificates with QR, deploy on Vercel. PWA for the "app" requirement.

## Core rules
- Volunteer hours are computed from QR check-in/check-out timestamps approved by the host, never typed by users.
- Events from unverified hosts default to "pending" until an admin approves.
- Every event shows trust badges: verified host, source linked, track record (past events with real check-ins), community confirmed. Users can report fake events.
- Certificates have a unique ID and a public /verify/[id] page.
- No fake or invented data. Seed with 15-25 real festivals, each with a source_url. Hindu-calendar dates shift yearly, so show approximate dates ("date_is_approximate") rather than inventing exact ones. Don't fabricate hosts.
- Secrets only in environment variables (.env.local, never committed). The Supabase service_role key is never used in frontend code.

## Database tables
profiles (linked to auth.users; name, phone, locality, role volunteer/host/admin, preferred_language), hosts (org_name, org_type temple_trust/samithi/nss_unit/ngo/other, contact_phone, proof_url, verified default false, owner_id), events (title, description, cultural_note, category, start_at, end_at, venue_name, landmark_note, lat, lng, host_id, source_url, trust_level unverified/source_linked/verified_host/community_confirmed, status pending/published/completed/cancelled, date_is_approximate), event_roles (event_id, role_name, slots_needed, shift_start, shift_end, reporting_point_note), signups (user_id, role_id, status), attendance (signup_id, checked_in_at, checked_out_at, approved_by, approved_at), certificates (public short unique id, user_id, event_id, hours, issued_at), reports (event_id, reporter_id, reason, status). Plus: trigger to auto-create a profile on signup, Row Level Security (public reads published events and verifies certificates; users only touch their own profile/signups/attendance; only a host's owner edits their events and approves attendance; only admins verify hosts, publish pending events, resolve reports), and a Postgres function computing hours from check-in/out.

## Maps plan
Start with Google Maps deep links (directions: https://www.google.com/maps/dir/?api=1&destination=LAT,LNG), then embed, then map view. Store lat/lng plus a landmark_note (rural venues often lack addresses). Add a separate volunteer reporting-point pin. Host form uses a draggable-pin venue picker. "Near me" sort via browser geolocation. If the team has no billing account for Google's JS API, use Leaflet + OpenStreetMap for the map view and keep Google Maps for the directions link. Restrict any API key by domain and API.

## AI guide plan
Replace the keyword bot with tool calling: search_events(city, category, date_range), get_event(id), my_volunteer_hours(user). It must answer only from database results, show event cards, and say "I couldn't find that" when nothing matches (prevents invented festivals).

## Design direction
Warm, editorial, trustworthy, not a startup template. Background #FAF7F2, text #1F1A17, primary maroon #7A1F2B, accent turmeric #D99A1E. Headings in a serif (Fraunces or Playfair Display), body Inter, Kannada via Noto Sans Kannada. Lucide icons only, no emojis, 12px radius, subtle borders, mobile-first (375px), real photography with credits.

## Stage roadmap (one prompt at a time; I test each stage before moving on)
1. PROJECT_SPEC.md (done)
2. Scaffold + design system + navbar/footer + hero-only home page
3. Supabase connection + SQL schema + RLS (Antigravity shows the SQL first; I paste it to you for review BEFORE running it in the Supabase SQL Editor)
4. Auth (signup/login, roles)
5. Seed script with real events (research together, with sources to verify)
6. Explore page + Event detail with trust badges
7. Volunteer signup by role + volunteer dashboard
8. Host dashboard: create event, roster, QR check-in/out, approve hours
9. Certificates (PDF + QR) + /verify/[id]
10. Maps
11. Admin approvals + report-event flow
12. AI guide with tool calling
13. Kannada toggle, PWA, polish, deploy to Vercel

## Current status
- Node.js installed, Vercel account created, Supabase project created (Mumbai region), keys saved privately (not shared in chat).
- PROJECT_SPEC.md created in my Antigravity project folder with the spec.
- Stage 2 prompt has been pasted into Antigravity's agent chat and it is currently running. I haven't seen the result yet.

## How I want you to help
- Give me ONE Antigravity prompt at a time, ready to paste, and tell me what to check afterwards.
- Review any SQL, code or errors I paste back before I run them.
- Keep explanations short and beginner-friendly. I'm not deeply technical.
- Help with: the Stage 3 prompt, the real-festival research list with sources, and the final pitch/slide outline when we get there.

My next message will be the result of Stage 2 (a description or error output).

Stages 1-4 done: scaffold, design, Supabase schema, auth (signup, login, dashboard, host setup). Admin account made. Next: Stage 5, seed real events with source links.