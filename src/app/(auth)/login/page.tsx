"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, Mail, Sparkles } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext) return "/overview";
  if (!rawNext.startsWith("/") || rawNext.startsWith("//") || rawNext.includes("\\")) {
    return "/overview";
  }
  return rawNext;
}

function LoginCard() {
  const searchParams = useSearchParams();
  const supabaseReady = isSupabaseConfigured();

  const authErrorParam = searchParams.get("error");
  const nextPath = getSafeNextPath(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingMagicLink, setLoadingMagicLink] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    authErrorParam === "auth_failed"
      ? "That sign-in link didn't work or expired. Please try again."
      : null
  );

  function buildCallbackUrl(): string {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
  }

  async function handleGoogleLogin() {
    if (!supabaseReady) return;
    setErrorMsg(null);
    setLoadingGoogle(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: buildCallbackUrl(),
        },
      });
      if (error) {
        setErrorMsg(error.message);
        setLoadingGoogle(false);
      }
    } catch {
      setErrorMsg("Could not start Google sign-in. Please try again.");
      setLoadingGoogle(false);
    }
  }

  async function handleMagicLinkSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabaseReady) return;
    setErrorMsg(null);
    setLoadingMagicLink(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: buildCallbackUrl(),
        },
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      setMagicLinkSent(true);
    } catch {
      setErrorMsg("Could not send your sign-in link. Please try again.");
    } finally {
      setLoadingMagicLink(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-[28px] border border-[#111111]/12 bg-white p-7 shadow-[0_20px_60px_rgba(15,23,42,0.08)] sm:p-9">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[#111111] transition-opacity hover:opacity-80"
        >
          <span
            aria-hidden="true"
            className="grid h-7 w-7 grid-cols-2 grid-rows-2 gap-0.5 rounded-lg bg-[#111111] p-1"
          >
            <span className="rounded-[2px] bg-[#FDE047]" />
            <span className="rounded-[2px] bg-[#FAF9F6]" />
            <span className="rounded-[2px] bg-[#FF6B4A]" />
            <span className="rounded-[2px] bg-[#2DD4BF]" />
          </span>
          <span className="text-lg font-extrabold tracking-[-0.03em]">
            Fullcut
          </span>
        </Link>

        <span className="mono-pill bg-[#FAF9F6]">0% CUT</span>
      </div>

      <div className="mt-7 space-y-2">
        <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#111111]">
          Sign in to your desk
        </h1>
        <p className="text-sm leading-relaxed text-[#64646A]">
          Keep track of Your Brand Deals, check contracts in plain English, and
          send invoices straight to your own payout link.
        </p>
      </div>

      {!supabaseReady ? (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#F59E0B]/35 bg-[#FEF3C7] p-4 text-sm text-[#92400E]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
          <div className="space-y-1">
            <p className="font-semibold text-[#78350F]">
              Supabase keys aren&apos;t set up yet
            </p>
            <p className="text-xs leading-relaxed">
              Add{" "}
              <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[11px]">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              and{" "}
              <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[11px]">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              to <code className="font-mono text-[11px]">.env.local</code> to
              enable sign-in.
            </p>
          </div>
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="mt-5 rounded-2xl bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
        >
          {errorMsg}
        </div>
      ) : null}

      {magicLinkSent ? (
        <div className="mt-6 space-y-4 rounded-2xl border border-[#10B981]/25 bg-[#D1FAE5]/45 p-5 text-center">
          <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D1FAE5] text-[#10B981]">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div className="space-y-1.5">
            <p className="text-base font-bold text-[#111111]">
              Check your inbox for your 1-click sign-in link
            </p>
            <p className="text-xs leading-relaxed text-[#64646A]">
              We sent a magic link to{" "}
              <span className="font-semibold text-[#111111]">{email}</span>.
              Open it on this device to jump straight into Fullcut.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setMagicLinkSent(false);
              setEmail("");
            }}
            className="text-xs font-semibold text-[#111111] underline underline-offset-4"
          >
            Use a different email
          </button>
        </div>
      ) : (
        <div className="mt-7 space-y-5">
          <button
            type="button"
            disabled={!supabaseReady || loadingGoogle || loadingMagicLink}
            onClick={handleGoogleLogin}
            className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#111111] px-6 py-3.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4 text-[#FDE047]" />
            {loadingGoogle ? "Opening Google..." : "Continue with Google"}
          </button>

          <div className="relative flex items-center justify-center">
            <span className="h-px w-full bg-[#111111]/10" />
            <span className="bg-white px-3 font-mono text-[11px] uppercase tracking-[0.06em] text-[#64646A]">
              OR EMAIL LINK
            </span>
            <span className="h-px w-full bg-[#111111]/10" />
          </div>

          <form onSubmit={handleMagicLinkSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-semibold text-[#111111]"
              >
                Email address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                disabled={!supabaseReady}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@channel.com"
                className="mt-1.5 w-full rounded-xl border border-[#111111]/15 bg-[#FAF9F6] px-4 py-2.5 text-sm text-[#111111] placeholder:text-[#64646A]/60 focus:border-[#111111] focus:outline-none disabled:opacity-60"
              />
            </div>

            <button
              type="submit"
              disabled={!supabaseReady || loadingMagicLink || loadingGoogle}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#111111] bg-white px-6 py-3 text-sm font-semibold text-[#111111] transition-colors hover:bg-[#FAF9F6] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Mail className="h-4 w-4" />
              {loadingMagicLink
                ? "Sending magic link..."
                : "Send 1-click sign-in link"}
            </button>
          </form>
        </div>
      )}

      <p className="mt-7 text-center text-xs leading-relaxed text-[#64646A]">
        By signing in you agree to our{" "}
        <Link href="/terms" className="underline underline-offset-2">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F6] px-4 py-12">
      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-[28px] border border-[#111111]/12 bg-white p-9 text-center text-sm text-[#64646A] shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
            Loading sign-in...
          </div>
        }
      >
        <LoginCard />
      </Suspense>
    </div>
  );
}
