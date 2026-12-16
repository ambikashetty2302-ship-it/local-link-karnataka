import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  Building2,
  Calendar,
  Clock,
  HandHeart,
  MapPin,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { ShiftStatusButton } from "./shift-status-button";

type SignupRow = {
  id: string;
  status: string;
  created_at: string;
  event_roles:
  | {
    id: string;
    role_name: string;
    shift_start: string;
    shift_end: string;
    reporting_point_note: string | null;
    events:
    | {
      id: string;
      title: string;
      venue_name: string;
      start_at: string;
    }
    | {
      id: string;
      title: string;
      venue_name: string;
      start_at: string;
    }[]
    | null;
  }
  | {
    id: string;
    role_name: string;
    shift_start: string;
    shift_end: string;
    reporting_point_note: string | null;
    events:
    | {
      id: string;
      title: string;
      venue_name: string;
      start_at: string;
    }
    | {
      id: string;
      title: string;
      venue_name: string;
      start_at: string;
    }[]
    | null;
  }[]
  | null;
};

function formatShiftRange(startAt: string, endAt: string) {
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

async function DashboardContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const { data: host } = await supabase
    .from("hosts")
    .select("id, org_name, org_type, verified")
    .eq("owner_id", user.id)
    .maybeSingle();

  const { data: signups, error: signupsError } = await supabase
    .from("signups")
    .select(
      `
      id,
      status,
      created_at,
      event_roles (
        id,
        role_name,
        shift_start,
        shift_end,
        reporting_point_note,
        events (
          id,
          title,
          venue_name,
          start_at
        )
      )
    `
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const profileName =
    (profile && typeof profile.name === "string" && profile.name.trim()) ||
    (profile &&
      typeof profile.full_name === "string" &&
      profile.full_name.trim()) ||
    "";

  const metadataName =
    (typeof user.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === "string" &&
      user.user_metadata.name.trim()) ||
    "";

  const displayName = profileName || metadataName || user.email || "Member";
  const role =
    profile && typeof profile.role === "string" && profile.role.trim()
      ? profile.role
      : "volunteer";

  const signupList = (signups ?? []) as SignupRow[];

  return (
    <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="rounded-lg border border-border bg-card p-6 shadow-soft sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <span className="mb-4 inline-block h-1 w-10 rounded-full bg-accent" />
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Welcome, {displayName}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Signed in as {user.email}
              </p>
            </div>

            <span className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-medium capitalize text-primary">
              <UserCheck className="size-3.5" aria-hidden="true" />
              <span>Role: {role}</span>
            </span>
          </div>

          {host ? (
            <div className="mt-6 flex flex-col gap-2 rounded-lg border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Building2
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {host.org_name}
                  </p>
                  <p className="text-xs capitalize text-muted-foreground">
                    {host.org_type.replace("_", " ")}
                  </p>
                </div>
              </div>

              <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground">
                <ShieldCheck
                  className={cn(
                    "size-3.5",
                    host.verified ? "text-primary" : "text-accent"
                  )}
                  aria-hidden="true"
                />
                <span>
                  {host.verified ? "Verified host" : "Pending admin verification"}
                </span>
              </span>
            </div>
          ) : (
            <div className="mt-6 flex flex-col gap-3 rounded-lg border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Represent a temple trust, samithi, NSS unit, or NGO?
              </p>
              <Link
                href="/host/setup"
                className={cn(
                  buttonVariants({ variant: "outline", size: "default" }),
                  "h-9 w-fit rounded-lg text-sm font-medium"
                )}
              >
                Set up organization
              </Link>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-border bg-card p-6 shadow-soft sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <HandHeart className="size-5 text-primary" aria-hidden="true" />
              <h2 className="font-heading text-xl font-semibold text-foreground">
                My volunteer shifts
              </h2>
            </div>
            <Link
              href="/explore"
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              Browse more festivals
            </Link>
          </div>

          {signupsError ? (
            <p className="mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-900">
              Could not load shifts: {signupsError.message}
            </p>
          ) : signupList.length === 0 ? (
            <p className="mt-4 rounded-lg border border-border bg-background p-4 text-sm text-muted-foreground">
              You haven&apos;t joined any volunteer shifts yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {signupList.map((item) => {
                const roleData = Array.isArray(item.event_roles)
                  ? item.event_roles[0]
                  : item.event_roles;
                const eventData = roleData
                  ? Array.isArray(roleData.events)
                    ? roleData.events[0]
                    : roleData.events
                  : null;

                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-background p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">
                          {roleData?.role_name ?? "Volunteer Role"}
                        </p>
                        <span
                          className={cn(
                            "rounded-md border px-2 py-0.5 text-xs font-medium capitalize",
                            item.status === "cancelled"
                              ? "border-border bg-muted text-muted-foreground"
                              : "border-primary/25 bg-primary/10 text-primary"
                          )}
                        >
                          {item.status}
                        </span>
                      </div>

                      {eventData && (
                        <p className="text-xs font-medium text-foreground/90">
                          <Link
                            href={`/explore/${eventData.id}`}
                            className="hover:underline"
                          >
                            {eventData.title}
                          </Link>
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {roleData?.shift_start && roleData?.shift_end && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3.5 text-primary" aria-hidden="true" />
                            <span>
                              {formatShiftRange(
                                roleData.shift_start,
                                roleData.shift_end
                              )}
                            </span>
                          </span>
                        )}
                        {eventData?.venue_name && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                            <span>{eventData.venue_name}</span>
                          </span>
                        )}
                        {eventData?.start_at && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                            <span>
                              {new Date(eventData.start_at).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                  timeZone: "Asia/Kolkata",
                                }
                              )}
                            </span>
                          </span>
                        )}
                      </div>

                      {roleData?.reporting_point_note && (
                        <p className="text-xs text-muted-foreground">
                          Reporting point: {roleData.reporting_point_note}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <ShiftStatusButton
                        signupId={item.id}
                        initialStatus={item.status}
                      />
                      {eventData?.id && (
                        <Link
                          href={`/explore/${eventData.id}`}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "w-fit shrink-0 text-xs"
                          )}
                        >
                          View event
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <p className="text-sm text-muted-foreground">
              Loading dashboard...
            </p>
          </div>
        </section>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}