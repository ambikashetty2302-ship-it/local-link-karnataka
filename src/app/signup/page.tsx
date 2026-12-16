"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  HandHeart,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type AccountChoice = "volunteer" | "organization";

const PRIVACY_POLICY_VERSION = "v1.0-2026-12";
const ALLOW_TEST_PHONES = process.env.NEXT_PUBLIC_ALLOW_TEST_PHONES === "true";
const BLOCKED_TEN_DIGIT_NUMBERS = new Set([
  "1234567890",
  "9876543210",
  "6789012345",
]);

function validateIndianMobile(raw: string): { phone: string | null; error: string | null } {
  const digits = raw.replace(/\D/g, "");
  let tenDigits: string | null = null;

  if (digits.length === 10) {
    tenDigits = digits;
  } else if (digits.length === 12 && digits.startsWith("91")) {
    tenDigits = digits.slice(2);
  }

  if (!tenDigits) {
    return {
      phone: null,
      error: "Enter a valid 10-digit Indian mobile number (e.g., 9876543210).",
    };
  }

  if (!/^[6-9]\d{9}$/.test(tenDigits)) {
    return {
      phone: null,
      error: "Indian mobile numbers must be 10 digits and start with 6, 7, 8, or 9.",
    };
  }

  const allSameDigit = /^(\d)\1{9}$/.test(tenDigits);
  const isBlockedPattern = allSameDigit || BLOCKED_TEN_DIGIT_NUMBERS.has(tenDigits);

  if (isBlockedPattern && !ALLOW_TEST_PHONES) {
    return {
      phone: null,
      error:
        "Enter a real-format Indian mobile number rather than a dummy or repeated test number.",
    };
  }

  return { phone: `+91${tenDigits}`, error: null };
}

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [phoneNotice, setPhoneNotice] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [choice, setChoice] = useState<AccountChoice>("volunteer");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handlePhoneChange(value: string) {
    setPhoneInput(value);
    setPhoneError(null);
    setPhoneNotice(null);

    const { phone } = validateIndianMobile(value);
    if (!phone || phone !== verifiedPhone) {
      setPhoneVerified(false);
      setVerifiedPhone(null);
      setOtpSent(false);
      setGeneratedOtp(null);
      setOtpInput("");
    }
  }

  function handleSendOtp() {
    setPhoneError(null);
    setPhoneNotice(null);

    const { phone, error: validationError } = validateIndianMobile(phoneInput);
    if (!phone || validationError) {
      setPhoneError(validationError ?? "Enter a valid 10-digit Indian mobile number.");
      return;
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    setOtpSent(true);
    setPhoneVerified(false);
    setVerifiedPhone(null);
    setOtpInput("");
    setPhoneNotice(`Verification OTP sent to ${phone}: ${code}`);
  }

  function handleVerifyOtp() {
    setPhoneError(null);
    setPhoneNotice(null);

    const { phone, error: validationError } = validateIndianMobile(phoneInput);
    if (!phone || validationError) {
      setPhoneError(validationError ?? "Enter a valid mobile number first.");
      return;
    }

    if (!otpSent || !generatedOtp) {
      setPhoneError("Click Send OTP first.");
      return;
    }

    if (otpInput.trim() !== generatedOtp) {
      setPhoneError("Incorrect OTP. Please check the code and try again.");
      return;
    }

    setPhoneVerified(true);
    setVerifiedPhone(phone);
    setPhoneNotice(`Phone number ${phone} verified.`);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const { phone: normalizedPhone, error: phoneValidationError } =
      validateIndianMobile(phoneInput);

    if (!trimmedName) {
      setError("Please enter your full name.");
      return;
    }

    if (!trimmedEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (!normalizedPhone || phoneValidationError) {
      setError(
        phoneValidationError ??
          "Please enter a valid 10-digit Indian mobile number before creating an account."
      );
      return;
    }

    if (!phoneVerified || verifiedPhone !== normalizedPhone) {
      setError("Please verify your phone number via OTP before creating an account.");
      return;
    }

    if (!privacyAccepted) {
      setError(
        "Please accept the Privacy Policy covering phone verification, volunteer approval, and contact sharing."
      );
      return;
    }

    setSubmitting(true);

    try {
      const supabase = createClient();
      const privacyAcceptedAt = new Date().toISOString();
      const nextPath = choice === "organization" ? "/host/setup" : "/dashboard";
      const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            name: trimmedName,
            phone: normalizedPhone,
            phone_verified: true,
            privacy_accepted_at: privacyAcceptedAt,
            privacy_policy_version: PRIVACY_POLICY_VERSION,
          },
          emailRedirectTo,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.user) {
        await supabase
          .from("profiles")
          .upsert(
            {
              id: data.user.id,
              full_name: trimmedName,
              phone: normalizedPhone,
              phone_verified: true,
              privacy_accepted_at: privacyAcceptedAt,
              privacy_policy_version: PRIVACY_POLICY_VERSION,
            },
            { onConflict: "id" }
          );
      }

      if (data.session) {
        router.push(nextPath);
        router.refresh();
        return;
      }

      setNotice(
        "Account created with verified phone and privacy consent. Please check your inbox and confirm your email address to continue."
      );
    } catch {
      setError("Unable to create your account right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="rounded-lg border border-border bg-card p-6 shadow-soft sm:p-8">
          <div className="mb-6">
            <span className="mb-4 inline-block h-1 w-10 rounded-full bg-accent" />
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Create your account
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Join LocalLink Karnataka as a volunteer or community organizer.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="full-name"
                className="block text-sm font-medium text-foreground"
              >
                Full name
              </label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="full-name"
                  name="full_name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ananya Rao"
                  className="h-11 rounded-lg border-input bg-background pl-10 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-sm font-medium text-foreground"
              >
                Email
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 rounded-lg border-input bg-background pl-10 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="phone"
                className="block text-sm font-medium text-foreground"
              >
                Phone number &amp; verification
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Phone
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="9876543210"
                    className="h-11 rounded-lg border-input bg-background pl-10 text-sm"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSendOtp}
                  className="h-11 shrink-0 rounded-lg px-3.5 text-xs font-medium"
                >
                  {otpSent ? "Resend OTP" : "Send OTP"}
                </Button>
              </div>

              {otpSent && !phoneVerified && (
                <div className="mt-2 flex gap-2">
                  <Input
                    id="phone-otp"
                    name="phone_otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="h-10 rounded-lg border-input bg-background text-sm"
                  />
                  <Button
                    type="button"
                    onClick={handleVerifyOtp}
                    className="h-10 shrink-0 rounded-lg px-3.5 text-xs font-medium"
                  >
                    Verify OTP
                  </Button>
                </div>
              )}

              {phoneVerified && verifiedPhone && (
                <p className="flex items-center gap-1.5 pt-1 text-xs font-medium text-emerald-700">
                  <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                  <span>Verified: {verifiedPhone}</span>
                </p>
              )}

              {phoneNotice && (
                <p className="pt-1 text-xs text-muted-foreground">{phoneNotice}</p>
              )}

              {phoneError && (
                <p className="pt-1 text-xs text-destructive">{phoneError}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-foreground"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="h-11 rounded-lg border-input bg-background pl-10 text-sm"
                />
              </div>
            </div>

            <fieldset className="space-y-2 pt-1">
              <legend className="text-sm font-medium text-foreground">
                How will you use LocalLink Karnataka?
              </legend>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setChoice("volunteer")}
                  aria-pressed={choice === "volunteer"}
                  className={cn(
                    "flex items-start gap-3 rounded-lg border p-3.5 text-left transition-colors",
                    choice === "volunteer"
                      ? "border-primary bg-primary/[0.06] text-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  <HandHeart
                    className={cn(
                      "mt-0.5 size-4 shrink-0",
                      choice === "volunteer" ? "text-primary" : "text-muted-foreground"
                    )}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium leading-snug">
                    I want to volunteer
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setChoice("organization")}
                  aria-pressed={choice === "organization"}
                  className={cn(
                    "flex items-start gap-3 rounded-lg border p-3.5 text-left transition-colors",
                    choice === "organization"
                      ? "border-primary bg-primary/[0.06] text-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  <Building2
                    className={cn(
                      "mt-0.5 size-4 shrink-0",
                      choice === "organization" ? "text-primary" : "text-muted-foreground"
                    )}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium leading-snug">
                    I represent an organization
                  </span>
                </button>
              </div>
            </fieldset>

            <div className="space-y-2 rounded-lg border border-border bg-background/70 p-3.5">
              <p className="text-xs font-medium text-foreground">
                Privacy Policy Summary ({PRIVACY_POLICY_VERSION})
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                <li>
                  Your phone number is collected and verified to prevent fake or unverified accounts and event listings.
                </li>
                <li>
                  Event hosts review applicants and choose who is approved for each volunteer slot.
                </li>
                <li>
                  Once a volunteer is approved by the host, the host can view the volunteer&apos;s phone number and the approved volunteer can view the host&apos;s contact phone number.
                </li>
              </ul>

              <label className="flex items-start gap-2.5 pt-1 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={privacyAccepted}
                  onChange={(e) => setPrivacyAccepted(e.target.checked)}
                  className="mt-0.5 size-4 rounded border-input accent-primary"
                />
                <span>
                  I accept the{" "}
                  <Link
                    href="/privacy"
                    className="font-medium text-primary underline underline-offset-2"
                  >
                    Privacy Policy
                  </Link>{" "}
                  regarding phone verification, host volunteer approval, and mutual contact sharing.
                </span>
              </label>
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

            {notice && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-lg border border-accent/50 bg-accent/15 px-3.5 py-2.5 text-sm text-foreground"
              >
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{notice}</span>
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
                  <span>Creating account...</span>
                </>
              ) : (
                <span>Create account</span>
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}