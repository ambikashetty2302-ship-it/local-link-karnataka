import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
    ArrowLeft,
    Calendar,
    Clock,
    ExternalLink,
    MapPin,
    ShieldCheck,
    Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { JoinRoleButton } from "./join-role-button";

type PageProps = {
    params: Promise<{ id: string }>;
};

const TRUST_LABELS: Record<
    string,
    { label: string; detail: string; badgeClass: string }
> = {
    verified_host: {
        label: "Verified Host",
        detail: "Organizer identity and details reviewed.",
        badgeClass: "bg-primary/10 text-primary border-primary/25",
    },
    community_confirmed: {
        label: "Community Confirmed",
        detail: "Confirmed by local participants or past check-ins.",
        badgeClass: "bg-accent/15 text-foreground border-accent/40",
    },
    source_linked: {
        label: "Source Linked",
        detail: "Linked to a public source; host verification pending.",
        badgeClass: "bg-secondary text-foreground border-border",
    },
    unverified: {
        label: "Unverified Listing",
        detail: "Awaiting source link or host verification.",
        badgeClass: "bg-muted text-muted-foreground border-border",
    },
};

function formatDateRange(
    startAt: string | null,
    endAt: string | null,
    approximate: boolean
) {
    if (!startAt) return "Date to be announced";
    const opts: Intl.DateTimeFormatOptions = {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
    };
    const start = new Date(startAt).toLocaleDateString("en-IN", opts);
    const end = endAt ? new Date(endAt).toLocaleDateString("en-IN", opts) : start;
    const range = start === end ? start : `${start} – ${end}`;
    return approximate ? `Approx. ${range}` : range;
}

function formatShiftTime(startAt: string, endAt: string) {
    const dateOpts: Intl.DateTimeFormatOptions = {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Kolkata",
    };
    const timeOpts: Intl.DateTimeFormatOptions = {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata",
    };
    const day = new Date(startAt).toLocaleDateString("en-IN", dateOpts);
    const start = new Date(startAt).toLocaleTimeString("en-IN", timeOpts);
    const end = new Date(endAt).toLocaleTimeString("en-IN", timeOpts);
    return `${day}, ${start} – ${end} IST`;
}

async function EventDetailContent({ params }: PageProps) {
    await connection();
    const { id } = await params;
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    const { data: event, error } = await supabase
        .from("events")
        .select(
            `
      id,
      title,
      description,
      cultural_note,
      category,
      start_at,
      end_at,
      venue_name,
      landmark_note,
      lat,
      lng,
      source_url,
      trust_level,
      status,
      date_is_approximate,
      hosts (
        org_name,
        org_type,
        verified
      ),
      event_roles (
        id,
        role_name,
        slots_needed,
        shift_start,
        shift_end,
        reporting_point_note
      )
    `
        )
        .eq("id", id)
        .single();

    if (error) {
        return (
            <main className="mx-auto min-h-screen max-w-4xl px-4 py-10 sm:px-6">
                <Link
                    href="/explore"
                    className="text-sm font-medium text-primary underline"
                >
                    Back to festivals
                </Link>
                <div className="mt-6 rounded-xl border border-red-300 bg-red-50 p-6 text-sm text-red-900">
                    <p className="font-semibold">Could not load event</p>
                    <p className="mt-1">ID: {id}</p>
                    <p className="mt-1">Error: {error.message}</p>
                </div>
            </main>
        );
    }

    if (!event) {
        notFound();
    }

    const roles = Array.isArray(event.event_roles) ? event.event_roles : [];
    const roleIds = roles.map((r) => r.id);

    const now = Date.now();
    const lastMoment = event.end_at ?? event.start_at;
    const eventEnded = lastMoment ? new Date(lastMoment).getTime() < now : false;

    // How many slots are already taken per shift (counts only, no names).
    const takenByRole = new Map<string, number>();
    if (roleIds.length > 0) {
        const { data: counts } = await supabase.rpc("slots_taken", {
            p_role_ids: roleIds,
        });
        for (const c of counts ?? []) {
            takenByRole.set(c.r_id, c.taken);
        }
    }

    const userSignupsByRole = new Map<string, { id: string; status: string }>();
    if (user && roleIds.length > 0) {
        const { data: mySignups } = await supabase
            .from("signups")
            .select("id, role_id, status")
            .eq("user_id", user.id)
            .in("role_id", roleIds);

        for (const s of mySignups ?? []) {
            userSignupsByRole.set(s.role_id, { id: s.id, status: s.status });
        }
    }

    const trust = TRUST_LABELS[event.trust_level] ?? TRUST_LABELS.unverified;
    const host = Array.isArray(event.hosts) ? event.hosts[0] : event.hosts;
    const mapsUrl =
        event.lat != null && event.lng != null
            ? `https://www.google.com/maps/dir/?api=1&destination=${event.lat},${event.lng}`
            : null;

    return (
        <main className="mx-auto min-h-screen max-w-4xl px-4 py-10 sm:px-6">
            <Link
                href="/explore"
                className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
            >
                <ArrowLeft className="size-4" aria-hidden="true" />
                <span>Back to festivals</span>
            </Link>

            <article className="mt-6 rounded-xl border border-border bg-card p-6 shadow-soft sm:p-8">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-secondary px-2.5 py-1 text-xs font-medium text-foreground">
                        {event.category}
                    </span>
                    <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${trust.badgeClass}`}
                    >
                        <ShieldCheck className="size-3.5" aria-hidden="true" />
                        <span>{trust.label}</span>
                    </span>
                    {event.date_is_approximate && (
                        <span className="rounded-md border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground">
                            Approximate date (shifts yearly)
                        </span>
                    )}
                    {eventEnded && (
                        <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                            Ended
                        </span>
                    )}
                </div>

                <h1 className="mt-4 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                    {event.title}
                </h1>

                <p className="mt-1 text-xs text-muted-foreground">{trust.detail}</p>

                <div className="mt-6 grid gap-4 rounded-lg border border-border bg-background p-4 text-sm sm:grid-cols-2">
                    <div className="flex items-start gap-2.5">
                        <Calendar
                            className="mt-0.5 size-4 shrink-0 text-primary"
                            aria-hidden="true"
                        />
                        <div>
                            <p className="font-medium text-foreground">Schedule</p>
                            <p className="text-muted-foreground">
                                {formatDateRange(
                                    event.start_at,
                                    event.end_at,
                                    Boolean(event.date_is_approximate)
                                )}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                        <MapPin
                            className="mt-0.5 size-4 shrink-0 text-primary"
                            aria-hidden="true"
                        />
                        <div>
                            <p className="font-medium text-foreground">{event.venue_name}</p>
                            {event.landmark_note && (
                                <p className="text-muted-foreground">{event.landmark_note}</p>
                            )}
                            {mapsUrl && (
                                <a
                                    href={mapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
                                >
                                    <span>Directions on Google Maps</span>
                                    <ExternalLink className="size-3" aria-hidden="true" />
                                </a>
                            )}
                        </div>
                    </div>
                </div>

                <div className="mt-6 space-y-4 text-base leading-relaxed text-foreground">
                    <p>{event.description}</p>

                    {event.cultural_note && (
                        <div className="rounded-lg border-l-4 border-accent bg-accent/10 p-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                                Cultural context
                            </p>
                            <p className="mt-1 text-sm text-foreground/90">
                                {event.cultural_note}
                            </p>
                        </div>
                    )}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
                    <div>
                        <span>Listed by: </span>
                        <strong className="font-medium text-foreground">
                            {host?.org_name ?? "Community Listing"}
                        </strong>
                        {host?.verified ? " (Verified)" : " (Unverified)"}
                    </div>

                    {event.source_url && (
                        <a
                            href={event.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                            <span>View public source</span>
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                        </a>
                    )}
                </div>
            </article>

            <section aria-labelledby="roles-heading" className="mt-8">
                <div className="flex items-center gap-2">
                    <Users className="size-5 text-primary" aria-hidden="true" />
                    <h2
                        id="roles-heading"
                        className="font-heading text-2xl font-semibold text-foreground"
                    >
                        Volunteer roles
                    </h2>
                </div>

                {roles.length === 0 ? (
                    <p className="mt-3 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
                        No volunteer shifts have been posted for this event yet.
                    </p>
                ) : (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        {roles.map((role) => {
                            const existing = userSignupsByRole.get(role.id) ?? null;
                            const taken = takenByRole.get(role.id) ?? 0;
                            const left = Math.max(role.slots_needed - taken, 0);
                            const isFull = left === 0;
                            return (
                                <div
                                    key={role.id}
                                    className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-soft"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2">
                                            <h3 className="font-semibold text-foreground">
                                                {role.role_name}
                                            </h3>
                                            <span
                                                className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${isFull
                                                        ? "bg-muted text-muted-foreground"
                                                        : "bg-secondary text-foreground"
                                                    }`}
                                            >
                                                {isFull
                                                    ? "Full"
                                                    : `${left} of ${role.slots_needed} left`}
                                            </span>
                                        </div>

                                        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                            <Clock className="size-3.5 text-primary" aria-hidden="true" />
                                            <span>
                                                {formatShiftTime(role.shift_start, role.shift_end)}
                                            </span>
                                        </p>

                                        {role.reporting_point_note && (
                                            <p className="mt-2 text-xs text-muted-foreground">
                                                <strong className="font-medium text-foreground">
                                                    Reporting point:
                                                </strong>{" "}
                                                {role.reporting_point_note}
                                            </p>
                                        )}
                                    </div>

                                    <JoinRoleButton
                                        roleId={role.id}
                                        eventId={event.id}
                                        isLoggedIn={Boolean(user)}
                                        initialSignupId={existing?.id ?? null}
                                        initialStatus={existing?.status ?? null}
                                        isFull={isFull}
                                        isPast={new Date(role.shift_end).getTime() < now}
                                    />
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </main>
    );
}

export default function EventDetailPage({ params }: PageProps) {
    return (
        <Suspense
            fallback={
                <main className="mx-auto min-h-screen max-w-4xl px-4 py-10 sm:px-6">
                    <p className="text-sm text-muted-foreground">Loading event...</p>
                </main>
            }
        >
            <EventDetailContent params={params} />
        </Suspense>
    );
}