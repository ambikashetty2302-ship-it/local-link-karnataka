import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Award, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PrintButton } from "./print-button";

function formatHours(checkedIn: string, checkedOut: string) {
  const diffMs = new Date(checkedOut).getTime() - new Date(checkedIn).getTime();
  if (diffMs <= 0) return "0 mins";
  const totalMins = Math.round(diffMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs === 0) return `${mins} min${mins === 1 ? "" : "s"}`;
  if (mins === 0) return `${hrs} hr${hrs === 1 ? "" : "s"}`;
  return `${hrs} hr${hrs === 1 ? "" : "s"} ${mins} min${mins === 1 ? "" : "s"}`;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

async function CertificateContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ signupId: string }>;
}) {
  const { signupId } = await paramsPromise;
  await connection();
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/certificates/${signupId}`);

  const { data: signup } = await supabase
    .from("signups")
    .select(
      `
      id,
      user_id,
      status,
      event_roles (
        role_name,
        shift_start,
        shift_end,
        events (
          id,
          title,
          venue_name,
          start_at,
          end_at,
          host_id,
          hosts (
            org_name,
            owner_id,
            verified
          )
        )
      )
    `
    )
    .eq("id", signupId)
    .maybeSingle();

  if (!signup) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-semibold text-foreground">
          Certificate not found
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We couldn&apos;t find a volunteer signup with this ID.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Back to dashboard
        </Link>
      </main>
    );
  }

  const roleData = Array.isArray(signup.event_roles)
    ? signup.event_roles[0]
    : signup.event_roles;
  const eventData = roleData
    ? Array.isArray(roleData.events)
      ? roleData.events[0]
      : roleData.events
    : null;
  const hostData = eventData
    ? Array.isArray(eventData.hosts)
      ? eventData.hosts[0]
      : eventData.hosts
    : null;

  const isOwner = signup.user_id === user.id;
  const isHost = hostData?.owner_id === user.id;
  if (!isOwner && !isHost) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-semibold text-foreground">
          Access denied
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You don&apos;t have permission to view this certificate.
        </p>
      </main>
    );
  }

  const { data: attendance, error: attendanceError } = await supabase
    .from("attendance")
    .select("checked_in_at, checked_out_at, approved_at")
    .eq("signup_id", signup.id)
    .maybeSingle();

  if (attendanceError) {
    console.error("Certificate attendance query error:", attendanceError);
  }

  if (!attendance?.checked_in_at || !attendance?.checked_out_at) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <Award className="mx-auto size-10 text-muted-foreground" />
        <h1 className="mt-4 font-heading text-2xl font-semibold text-foreground">
          Certificate not ready yet
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {!attendance?.checked_in_at
            ? "Scan the host's QR code at the venue to check in first."
            : "You are checked in. Scan the host's QR code again when your shift ends to check out and unlock your certificate."}
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Back to dashboard
        </Link>
      </main>
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", signup.user_id)
    .maybeSingle();

  const volunteerName = profile?.full_name?.trim() || "Volunteer";
  const hoursLogged = formatHours(
    attendance.checked_in_at,
    attendance.checked_out_at
  );
  const eventDate = eventData?.start_at
    ? formatDate(eventData.start_at)
    : formatDate(attendance.checked_in_at);

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to dashboard</span>
        </Link>
        <PrintButton />
      </div>

      <article className="relative overflow-hidden rounded-xl border-4 border-double border-primary/40 bg-card p-8 text-center shadow-soft sm:p-14 print:rounded-none print:border-primary print:shadow-none">
        <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Award className="size-8" aria-hidden="true" />
        </div>

        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          LocalLink Karnataka
        </p>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Certificate of Appreciation
        </h1>

        <p className="mt-8 text-sm text-muted-foreground">
          This is proudly presented to
        </p>
        <p className="mt-2 font-heading text-3xl font-semibold text-foreground sm:text-4xl">
          {volunteerName}
        </p>

        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-foreground/90">
          for volunteering as{" "}
          <span className="font-semibold">
            {roleData?.role_name || "Volunteer"}
          </span>{" "}
          at{" "}
          <span className="font-semibold">
            {eventData?.title || "Karnataka Festival"}
          </span>
          {eventData?.venue_name ? `, ${eventData.venue_name}` : ""}, held on{" "}
          <span className="font-semibold">{eventDate}</span>.
        </p>

        <div className="mx-auto mt-8 inline-flex flex-wrap items-center justify-center gap-6 rounded-lg border border-border bg-background px-6 py-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Hours completed</p>
            <p className="font-semibold text-foreground">{hoursLogged}</p>
          </div>
          <div className="hidden h-8 w-px bg-border sm:block" />
          <div>
            <p className="text-xs text-muted-foreground">Certificate ID</p>
            <p className="font-mono text-xs font-medium text-foreground">
              {signup.id.slice(0, 8).toUpperCase()}
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-6 border-t border-border pt-8 sm:flex-row">
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">
              {hostData?.org_name || "Event Organizer"}
            </p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
              {hostData?.verified && (
                <ShieldCheck
                  className="size-3.5 text-primary"
                  aria-hidden="true"
                />
              )}
              <span>
                {hostData?.verified ? "Verified Host" : "Festival Host"}
              </span>
            </p>
          </div>

          <div className="text-right">
            <p className="text-xs text-muted-foreground">Issued on</p>
            <p className="text-sm font-medium text-foreground">
              {formatDate(attendance.checked_out_at)}
            </p>
          </div>
        </div>
      </article>
    </main>
  );
}

export default function CertificatePage({
  params,
}: {
  params: Promise<{ signupId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-muted-foreground">
          Loading certificate...
        </main>
      }
    >
      <CertificateContent paramsPromise={params} />
    </Suspense>
  );
}
