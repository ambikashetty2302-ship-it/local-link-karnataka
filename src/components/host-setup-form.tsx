"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  Link2,
  Loader2,
  Phone,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ORG_TYPES = [
  { value: "temple_trust", label: "Temple Trust" },
  { value: "samithi", label: "Samithi" },
  { value: "nss_unit", label: "NSS Unit" },
  { value: "ngo", label: "NGO" },
  { value: "other", label: "Other" },
] as const;

type OrgType = (typeof ORG_TYPES)[number]["value"];

interface HostSetupFormProps {
  ownerId: string;
}

export function HostSetupForm({ ownerId }: HostSetupFormProps) {
  const router = useRouter();
  const [orgName, setOrgName] = useState("");
  const [orgType, setOrgType] = useState<OrgType>("samithi");
  const [contactPhone, setContactPhone] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedOrgName = orgName.trim();
    const trimmedPhone = contactPhone.trim();
    const trimmedProof = proofUrl.trim();

    if (!trimmedOrgName) {
      setError("Please enter your organization name.");
      return;
    }

    if (!trimmedPhone) {
      setError("Please enter a contact phone number.");
      return;
    }

    if (trimmedProof) {
      try {
        new URL(trimmedProof);
      } catch {
        setError("Proof link must be a valid URL (for example, https://...).");
        return;
      }
    }

    setSubmitting(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const currentOwnerId = user?.id ?? ownerId;

      const { error: insertError } = await supabase.from("hosts").insert({
        org_name: trimmedOrgName,
        org_type: orgType,
        contact_phone: trimmedPhone,
        proof_url: trimmedProof || null,
        owner_id: currentOwnerId,
      });

      if (insertError) {
        setError(insertError.message);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to save your organization right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor="org-name"
          className="block text-sm font-medium text-foreground"
        >
          Organization name
        </label>
        <div className="relative">
          <Building2
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="org-name"
            name="org_name"
            type="text"
            required
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="Sri Veerabhadreshwara Seva Samithi"
            className="h-11 rounded-lg border-input bg-background pl-10 text-sm"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="org-type"
          className="block text-sm font-medium text-foreground"
        >
          Organization type
        </label>
        <select
          id="org-type"
          name="org_type"
          value={orgType}
          onChange={(e) => setOrgType(e.target.value as OrgType)}
          className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {ORG_TYPES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="contact-phone"
          className="block text-sm font-medium text-foreground"
        >
          Contact phone
        </label>
        <div className="relative">
          <Phone
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="contact-phone"
            name="contact_phone"
            type="tel"
            autoComplete="tel"
            required
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="+91 98450 00000"
            className="h-11 rounded-lg border-input bg-background pl-10 text-sm"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="proof-url"
          className="block text-sm font-medium text-foreground"
        >
          Proof link <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <div className="relative">
          <Link2
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="proof-url"
            name="proof_url"
            type="url"
            value={proofUrl}
            onChange={(e) => setProofUrl(e.target.value)}
            placeholder="https://example.org/registration"
            className="h-11 rounded-lg border-input bg-background pl-10 text-sm"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Link to your official site, social page, or public notice to help admins verify your host profile.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <Button
        type="submit"
        disabled={submitting}
        className="h-11 w-full rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        {submitting ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>Saving organization...</span>
          </>
        ) : (
          <span>Save host organization</span>
        )}
      </Button>
    </form>
  );
}
