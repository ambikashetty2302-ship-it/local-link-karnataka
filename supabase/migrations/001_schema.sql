-- LocalLink Karnataka: Initial Schema, Functions, Triggers, and RLS Policies
-- Migration: 001_schema.sql

-- Enable pgcrypto for gen_random_uuid() if not already enabled
create extension if not exists pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- Profiles linked 1:1 to Supabase Auth users
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  phone text,
  locality text,
  role text not null default 'volunteer'
    check (role in ('volunteer', 'host', 'admin')),
  preferred_language text not null default 'en'
    check (preferred_language in ('en', 'kn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Event hosts (temple trusts, samithis, NSS units, NGOs, etc.)
create table public.hosts (
  id uuid primary key default gen_random_uuid(),
  org_name text not null,
  org_type text not null
    check (org_type in ('temple_trust', 'samithi', 'nss_unit', 'ngo', 'other')),
  contact_phone text not null,
  proof_url text,
  verified boolean not null default false,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Cultural festivals and community events
create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  cultural_note text,
  category text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  venue_name text not null,
  landmark_note text,
  lat double precision,
  lng double precision,
  host_id uuid not null references public.hosts(id) on delete cascade,
  source_url text,
  trust_level text not null default 'unverified'
    check (trust_level in ('unverified', 'source_linked', 'verified_host', 'community_confirmed')),
  status text not null default 'pending'
    check (status in ('pending', 'published', 'completed', 'cancelled')),
  date_is_approximate boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_end_after_start check (end_at >= start_at)
);

-- Volunteer roles within an event
create table public.event_roles (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  role_name text not null,
  slots_needed integer not null default 1 check (slots_needed > 0),
  shift_start timestamptz not null,
  shift_end timestamptz not null,
  reporting_point_note text,
  created_at timestamptz not null default now(),
  constraint event_roles_shift_valid check (shift_end >= shift_start)
);

-- Volunteer signups for an event role
create table public.signups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id uuid not null references public.event_roles(id) on delete cascade,
  status text not null default 'registered'
    check (status in ('registered', 'confirmed', 'cancelled', 'no_show')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, role_id)
);

-- Check-in / check-out attendance records approved by the host
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  signup_id uuid not null unique references public.signups(id) on delete cascade,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_checkout_after_checkin
    check (checked_out_at is null or checked_in_at is null or checked_out_at >= checked_in_at)
);

-- Verifiable volunteer certificates with a public short ID
create table public.certificates (
  id text primary key
    default ('LLK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  hours numeric(6, 2) not null check (hours >= 0),
  issued_at timestamptz not null default now(),
  unique (user_id, event_id)
);

-- Community reports on events
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  status text not null default 'open'
    check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helpful indexes for common lookups
create index idx_hosts_owner_id on public.hosts(owner_id);
create index idx_events_host_id on public.events(host_id);
create index idx_events_status_start_at on public.events(status, start_at);
create index idx_event_roles_event_id on public.event_roles(event_id);
create index idx_signups_user_id on public.signups(user_id);
create index idx_signups_role_id on public.signups(role_id);
create index idx_certificates_user_id on public.certificates(user_id);
create index idx_reports_event_id on public.reports(event_id);

-- ============================================================================
-- 2. UTILITY FUNCTIONS & TRIGGERS
-- ============================================================================

-- Compute measured volunteer hours from check-in and check-out timestamps.
-- Returns hours rounded to 2 decimal places, or 0.00 if incomplete/invalid.
create or replace function public.compute_volunteer_hours(
  p_checked_in_at timestamptz,
  p_checked_out_at timestamptz
)
returns numeric
language sql
immutable
as $$
  select case
    when p_checked_in_at is null
      or p_checked_out_at is null
      or p_checked_out_at < p_checked_in_at
    then 0.00::numeric
    else round((extract(epoch from (p_checked_out_at - p_checked_in_at)) / 3600.0)::numeric, 2)
  end;
$$;

-- Auto-update updated_at column
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger trg_hosts_updated_at
  before update on public.hosts
  for each row execute function public.set_updated_at();

create trigger trg_events_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

create trigger trg_signups_updated_at
  before update on public.signups
  for each row execute function public.set_updated_at();

create trigger trg_attendance_updated_at
  before update on public.attendance
  for each row execute function public.set_updated_at();

create trigger trg_reports_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

-- Auto-create a profiles row when a new auth user signs up.
-- Always defaults role to 'volunteer' so users cannot self-assign 'admin'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, phone, preferred_language)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    new.phone,
    case
      when (new.raw_user_meta_data ->> 'preferred_language') in ('en', 'kn')
        then new.raw_user_meta_data ->> 'preferred_language'
      else 'en'
    end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 3. RLS HELPER FUNCTIONS (SECURITY DEFINER to avoid recursive RLS lookups)
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid();
$$;

create or replace function public.is_host_owner(p_host_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.hosts
    where id = p_host_id
      and owner_id = auth.uid()
  );
$$;

create or replace function public.is_host_verified(p_host_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.hosts
    where id = p_host_id
      and verified = true
  );
$$;

create or replace function public.current_event_status(p_event_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select status
  from public.events
  where id = p_event_id;
$$;

create or replace function public.is_role_host_owner(p_role_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.event_roles er
    join public.events e on e.id = er.event_id
    join public.hosts h on h.id = e.host_id
    where er.id = p_role_id
      and h.owner_id = auth.uid()
  );
$$;

create or replace function public.is_signup_host_owner(p_signup_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.signups s
    join public.event_roles er on er.id = s.role_id
    join public.events e on e.id = er.event_id
    join public.hosts h on h.id = e.host_id
    where s.id = p_signup_id
      and h.owner_id = auth.uid()
  );
$$;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.hosts enable row level security;
alter table public.events enable row level security;
alter table public.event_roles enable row level security;
alter table public.signups enable row level security;
alter table public.attendance enable row level security;
alter table public.certificates enable row level security;
alter table public.reports enable row level security;

-- ---- profiles ----
-- Users can read only their own profile (admins can also read for moderation).
create policy "profiles_select_own_or_admin"
  on public.profiles
  for select
  using (auth.uid() = id or public.is_admin());

-- Users can edit only their own profile and cannot escalate their role.
create policy "profiles_update_own_or_admin"
  on public.profiles
  for update
  using (auth.uid() = id or public.is_admin())
  with check (
    public.is_admin()
    or (auth.uid() = id and role = public.current_profile_role())
  );

-- ---- hosts ----
-- Verified hosts are publicly viewable; owners see their own unverified host; admins see all.
create policy "hosts_select_public_verified_or_owner_or_admin"
  on public.hosts
  for select
  using (
    verified = true
    or owner_id = auth.uid()
    or public.is_admin()
  );

-- Authenticated users can register a host org for themselves (starts unverified).
create policy "hosts_insert_owner"
  on public.hosts
  for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and verified = false
  );

-- Host owners can edit their own host details but cannot self-verify.
create policy "hosts_update_owner_no_verify"
  on public.hosts
  for update
  to authenticated
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and verified = public.is_host_verified(id)
  );

-- Admins can update any host (including verifying hosts).
create policy "hosts_update_admin"
  on public.hosts
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---- events ----
-- Anyone (anon or authenticated) can read published events; owners and admins see their drafts/pending.
create policy "events_select_published_or_owner_or_admin"
  on public.events
  for select
  using (
    status = 'published'
    or public.is_host_owner(host_id)
    or public.is_admin()
  );

-- Host owners can create events for their host. Unverified hosts default/must start as 'pending'.
create policy "events_insert_host_owner_or_admin"
  on public.events
  for insert
  to authenticated
  with check (
    public.is_admin()
    or (
      public.is_host_owner(host_id)
      and (status = 'pending' or public.is_host_verified(host_id))
    )
  );

-- Only a host's owner can edit that host's events (cannot publish pending events without admin).
create policy "events_update_host_owner"
  on public.events
  for update
  to authenticated
  using (public.is_host_owner(host_id))
  with check (
    public.is_host_owner(host_id)
    and (
      status = public.current_event_status(id)
      or (
        public.current_event_status(id) <> 'pending'
        and status in ('completed', 'cancelled')
      )
      or (
        public.is_host_verified(host_id)
        and status = 'published'
      )
    )
  );

-- Only admins can publish pending events (or update any event status/fields).
create policy "events_update_admin"
  on public.events
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Host owners or admins can delete their events.
create policy "events_delete_host_owner_or_admin"
  on public.events
  for delete
  to authenticated
  using (public.is_host_owner(host_id) or public.is_admin());

-- ---- event_roles ----
-- Anyone can read roles for published events; host owners and admins can read roles for their events.
create policy "event_roles_select_visible_events"
  on public.event_roles
  for select
  using (
    exists (
      select 1
      from public.events e
      where e.id = event_id
        and (
          e.status = 'published'
          or public.is_host_owner(e.host_id)
          or public.is_admin()
        )
    )
  );

-- Only the host owner or an admin can create/edit/delete roles for an event.
create policy "event_roles_insert_host_owner_or_admin"
  on public.event_roles
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.events e
      where e.id = event_id
        and (public.is_host_owner(e.host_id) or public.is_admin())
    )
  );

create policy "event_roles_update_host_owner_or_admin"
  on public.event_roles
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.events e
      where e.id = event_id
        and (public.is_host_owner(e.host_id) or public.is_admin())
    )
  )
  with check (
    exists (
      select 1
      from public.events e
      where e.id = event_id
        and (public.is_host_owner(e.host_id) or public.is_admin())
    )
  );

create policy "event_roles_delete_host_owner_or_admin"
  on public.event_roles
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.events e
      where e.id = event_id
        and (public.is_host_owner(e.host_id) or public.is_admin())
    )
  );

-- ---- signups ----
-- Users can read only their own signups (host owners can read signups for their events; admins see all).
create policy "signups_select_own_or_host_or_admin"
  on public.signups
  for select
  to authenticated
  using (
    auth.uid() = user_id
    or public.is_role_host_owner(role_id)
    or public.is_admin()
  );

-- Users can create signups only for themselves.
create policy "signups_insert_own"
  on public.signups
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Users can edit only their own signups (host owners/admins can update status if needed).
create policy "signups_update_own_or_host_or_admin"
  on public.signups
  for update
  to authenticated
  using (
    auth.uid() = user_id
    or public.is_role_host_owner(role_id)
    or public.is_admin()
  )
  with check (
    auth.uid() = user_id
    or public.is_role_host_owner(role_id)
    or public.is_admin()
  );

-- Users can delete only their own signups (or admins).
create policy "signups_delete_own_or_admin"
  on public.signups
  for delete
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- ---- attendance ----
-- Users can read their own attendance; host owners can read attendance for their events; admins see all.
create policy "attendance_select_own_or_host_or_admin"
  on public.attendance
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.signups s
      where s.id = signup_id
        and s.user_id = auth.uid()
    )
    or public.is_signup_host_owner(signup_id)
    or public.is_admin()
  );

-- Users can record their own check-in (without self-approving); host owners and admins can insert too.
create policy "attendance_insert_own_or_host_or_admin"
  on public.attendance
  for insert
  to authenticated
  with check (
    (
      exists (
        select 1
        from public.signups s
        where s.id = signup_id
          and s.user_id = auth.uid()
      )
      and approved_by is null
      and approved_at is null
    )
    or public.is_signup_host_owner(signup_id)
    or public.is_admin()
  );

-- Users can edit their own unapproved attendance timestamps (cannot self-approve).
create policy "attendance_update_own_unapproved"
  on public.attendance
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.signups s
      where s.id = signup_id
        and s.user_id = auth.uid()
    )
    and approved_by is null
    and approved_at is null
  )
  with check (
    exists (
      select 1
      from public.signups s
      where s.id = signup_id
        and s.user_id = auth.uid()
    )
    and approved_by is null
    and approved_at is null
  );

-- Only the host's owner (or an admin) can approve attendance.
create policy "attendance_update_host_owner_or_admin"
  on public.attendance
  for update
  to authenticated
  using (
    public.is_signup_host_owner(signup_id)
    or public.is_admin()
  )
  with check (
    public.is_signup_host_owner(signup_id)
    or public.is_admin()
  );

-- ---- certificates ----
-- Anyone can verify certificates publicly by id.
create policy "certificates_select_public"
  on public.certificates
  for select
  using (true);

-- Only host owners (for their events) or admins can issue certificates.
create policy "certificates_insert_host_owner_or_admin"
  on public.certificates
  for insert
  to authenticated
  with check (
    public.is_admin()
    or exists (
      select 1
      from public.events e
      where e.id = event_id
        and public.is_host_owner(e.host_id)
    )
  );

-- ---- reports ----
-- Reporters can read their own reports; admins can read all reports.
create policy "reports_select_own_or_admin"
  on public.reports
  for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_admin());

-- Authenticated users can submit a new report (must start as 'open').
create policy "reports_insert_authenticated"
  on public.reports
  for insert
  to authenticated
  with check (
    auth.uid() = reporter_id
    and status = 'open'
  );

-- Only admins can update/resolve reports.
create policy "reports_update_admin"
  on public.reports
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
