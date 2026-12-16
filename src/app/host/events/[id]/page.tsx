import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Clock, MessageCircle, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SignupApprovalButtons } from "./signup-approval-buttons";

type PageProps = {
    params: Promise<{ id: string }>;
};

type Role = {
    id: string;
    role_name: string;
    slots_needed: number;
    shift_start: string;
    shift_end: string;
    reporting_point_note: string | null;
};

type RosterApplicantRow = {
    signup_id: string;
    role_id: string;
    user_id: string;
    status: string;
    full_name: string | null;
    phone: string | null;
};

const STATUS_LABEL: Record<string, string> = {
    registered: "Pending approval",
    confirmed: "Approved",
    completed: "Completed",
    no_show: "No show",
};

function formatShift(startAt: string, endAt: string) {
    const day = new Date(startAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Kolkata",
    });
    const t: Intl.DateTimeFormatOptions = {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata",
    };
    return `${day}, ${new Date(startAt).toLocaleTimeString("en-IN", t)} – ${new Date(
        endAt
    ).toLocaleTimeString("en-IN", t)} IST`;
}

function whatsappNumber(phone: string) {
    const digits = phone.replace(/\D/g, "");
    return digits.length === 10 ? `91${digits}` : digits;
}

async function RosterContent({ params }: PageProps) {
    await connection();
    const { id } = await params;
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect(`/login?next=/host/events/${id}`);

    const { data: host } = await supabase
        .from("hosts")
        .select("id")
        .eq("owner_id", user.id)
        .limit(1)
        .maybeSingle();
    if (!host) redirect("/host/setup");

    const { data: event } = await supabase
        .from("events")
        .select(
            `id, title, host_id, status,
             event_roles ( id, role_name, slots_needed, shift_start, shift_end, reporting_point_note )`
        )
        .eq("id", id)
        .maybeSingle();

    if (!event || event.host_id !== host.id) notFound();

    const roles = ((event.event_roles ?? []) as Role[])
        .slice()
        .sort((a, b) => a.shift_start.localeCompare(b.shift_start));
    const roleIds = roles.map((r) => r.id);

    let applicantRows: RosterApplicantRow[] = [];
    let rpcWarning: string | null = null;

    if (roleIds.length > 0) {
        const { data: rpcRows, error: rpcError } = await supabase.rpc(
            "get_roster_applicants",
            { p_event_id: id }
        );

        if (!rpcError && Array.isArray(rpcRows)) {
            applicantRows = rpcRows as RosterApplicantRow[];
        } else {
            if (rpcError) {
                rpcWarning = rpcError.message;
            }
            const { data: signups } = await supabase
                .from("signups")
                .select("id, role_id, user_id, status")
                .in("role_id", roleIds)
                .neq("status", "cancelled");

            const userIds = Array.from(new Set((signups ?? []).map((s) => s.user_id)));
            const { data: profiles } = userIds.length
                ? await supabase.from("profiles").select("*").in("id", userIds)
                : { data: [] as Record<string, unknown>[] };

            const profileById = new Map<string, { full_name: string | null; phone: string | null }>();
            for (const row of profiles ?? []) {
                const displayName =
                    (typeof row.full_name === "string" && row.full_name.trim()) ||
                    (typeof row.name === "string" && row.name.trim()) ||
                    null;
                profileById.set(String(row.id), {
                    full_name: displayName,
                    phone: typeof row.phone === "string" ? row.phone : null,
                });
            }

            applicantRows = (signups ?? []).map((s) => {
                const p = profileById.get(s.user_id);
                const isApproved = s.status === "confirmed" || s.status === "completed";
                return {
                    signup_id: s.id,
                    role_id: s.role_id,
                    user_id: s.user_id,
                    status: s.status,
                    full_name: p?.full_name ?? null,
                    phone: isApproved ? p?.phone ?? null : null,
                };
            });
        }
    }

    return (
        <main className="mx-auto min-h-screen max-w-3xl px-4 py-10 sm:px-6">
            <Link
                href="/host/events"
                className="text-sm font-medium text-muted-foreground hover:text-foreground"
            >
                Back to my events
            </Link>
            <h1 className="mt-4 font-heading text-3xl font-semibold text-foreground">
                {event.title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
                Select who volunteers for each shift. Contact details unlock once a volunteer is approved.
            </p>
            {rpcWarning && (
                <p className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    Roster lookup note: {rpcWarning}
                </p>
            )}
            <Link
                href={`/host/events/${id}/checkin`}
                className="mt-3 inline-flex rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
                Open check-in QR code
            </Link>

            {roles.length === 0 ? (
                <p className="mt-6 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
                    This event has no volunteer shifts.
                </p>
            ) : (
                <div className="mt-6 space-y-5">
                    {roles.map((role) => {
                        const roleSignups = applicantRows.filter((s) => s.role_id === role.id);
                        const approvedCount = roleSignups.filter(
                            (s) => s.status === "confirmed" || s.status === "completed"
                        ).length;
                        return (
                            <section
                                key={role.id}
                                className="rounded-xl border border-border bg-card p-5 shadow-soft"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <h2 className="font-semibold text-foreground">{role.role_name}</h2>
                                    <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-foreground">
                                        {approvedCount} of {role.slots_needed} approved ({roleSignups.length} applicants)
                                    </span>
                                </div>
                                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                    <Clock className="size-3.5 text-primary" aria-hidden="true" />
                                    <span>{formatShift(role.shift_start, role.shift_end)}</span>
                                </p>

                                {roleSignups.length === 0 ? (
                                    <p className="mt-4 text-sm text-muted-foreground">
                                        No applicants yet.
                                    </p>
                                ) : (
                                    <ul className="mt-4 divide-y divide-border">
                                        {roleSignups.map((s) => {
                                            const isApproved =
                                                s.status === "confirmed" || s.status === "completed";
                                            const visiblePhone = isApproved ? s.phone : null;
                                            return (
                                                <li
                                                    key={s.signup_id}
                                                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                                                >
                                                    <div>
                                                        <p className="text-sm font-medium text-foreground">
                                                            {s.full_name || "Volunteer"}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {STATUS_LABEL[s.status] ?? s.status}
                                                            {visiblePhone
                                                                ? ` · ${visiblePhone}`
                                                                : s.status === "registered"
                                                                    ? " · Approve to view contact number"
                                                                    : ""}
                                                        </p>
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <SignupApprovalButtons
                                                            signupId={s.signup_id}
                                                            currentStatus={s.status}
                                                        />

                                                        {visiblePhone && (
                                                            <>
                                                                <a
                                                                    href={`tel:${visiblePhone}`}
                                                                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                                                                >
                                                                    <Phone className="size-3.5" aria-hidden="true" />
                                                                    <span>Call</span>
                                                                </a>
                                                                <a
                                                                    href={`https://wa.me/${whatsappNumber(visiblePhone)}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                                                                >
                                                                    <MessageCircle className="size-3.5" aria-hidden="true" />
                                                                    <span>WhatsApp</span>
                                                                </a>
                                                            </>
                                                        )}
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </section>
                        );
                    })}
                </div>
            )}
        </main>
    );
}

export default function RosterPage({ params }: PageProps) {
    return (
        <Suspense
            fallback={
                <main className="mx-auto min-h-screen max-w-3xl px-4 py-10">
                    <p className="text-sm text-muted-foreground">Loading...</p>
                </main>
            }
        >
            <RosterContent params={params} />
        </Suspense>
    );
}