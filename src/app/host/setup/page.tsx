import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CheckCircle2, PlusCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { HostSetupForm } from "@/components/host-setup-form";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

async function HostSetupContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: existingHost } = await supabase
    .from("hosts")
    .select("id, org_name, verified")
    .eq("owner_id", user.id)
    .maybeSingle();

  return (
    <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="rounded-lg border border-border bg-card p-6 shadow-soft sm:p-8">
          <div className="mb-6">
            <span className="mb-4 inline-block h-1 w-10 rounded-full bg-accent" />
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {existingHost ? "Organization profile" : "Set up your organization"}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Add your trust, samithi, NSS unit, or NGO details to host events.
            </p>
          </div>

          {existingHost && (
            <div className="mb-6 flex flex-col gap-3 rounded-lg border border-primary/25 bg-primary/5 p-3.5 text-xs">
              <div className="flex items-center gap-2 text-foreground">
                <CheckCircle2
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>
                  Active host: <strong>{existingHost.org_name}</strong>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/host/events"
                  className="w-fit text-xs font-medium text-primary underline-offset-4 hover:underline"
                >
                  View my events and volunteers
                </Link>
                <Link
                  href="/host/events/new"
                  className={cn(
                    buttonVariants({ variant: "default", size: "sm" }),
                    "w-fit gap-1.5 text-xs"
                  )}
                >
                  <PlusCircle className="size-3.5" aria-hidden="true" />
                  <span>Create an event</span>
                </Link>
              </div>
            </div>
          )}

          <HostSetupForm ownerId={user.id} />
        </div>
      </div>
    </section>
  );
}

export default function HostSetupPage() {
  return (
    <Suspense
      fallback={
        <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto w-full max-w-md">
            <p className="text-sm text-muted-foreground">
              Loading organization setup...
            </p>
          </div>
        </section>
      }
    >
      <HostSetupContent />
    </Suspense>
  );
}
