"use client";

import Link from "next/link";
import { Suspense, useActionState, useState } from "react";
import { AuthCoach } from "@/components/coach/auth-coach";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loginAction } from "./actions";

// Sign-in page, repainted in the Captain Maged look (Dec 2026).
// Same form and sign-in logic as before; only the look changed.
export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, undefined);
  const [showPw, setShowPw] = useState(false);
  const [typingPw, setTypingPw] = useState(false);
  const [touched, setTouched] = useState(false);

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10 font-sans text-foreground">
      {[
        { top: "18%", left: "-6%", width: "40%" },
        { top: "30%", left: "-10%", width: "28%" },
        { top: "70%", right: "-8%", width: "38%" },
        { top: "82%", right: "-4%", width: "26%" },
      ].map((s, i) => (
        <span key={i} aria-hidden className="absolute -z-10 h-1.5 rounded-full bg-white opacity-15" style={s} />
      ))}

      <div aria-hidden className="nova-grass absolute inset-x-0 bottom-0 -z-10 h-10 border-t-4 border-edge" />

      <div className="flex w-full max-w-[440px] flex-col gap-6">
        <Link href="/" aria-label="Nova Solution home" className="flex items-center gap-3 self-center no-underline">
          <span className="grid size-10 place-items-center rounded-xl border-[3px] border-edge bg-primary font-display text-xl italic font-black text-white shadow-[0_4px_0_var(--edge)]">
            N
          </span>
          <span className="font-display text-2xl italic font-black">Nova Solution</span>
        </Link>

        <div className="-mb-6 flex min-h-[150px] items-end justify-center">
          <Suspense>
            <AuthCoach typing={typingPw} shown={showPw} touched={touched} error={Boolean(state?.error)} />
          </Suspense>
        </div>

        <div className="relative overflow-hidden rounded-[20px] border-4 border-edge bg-white text-[#202d4d] shadow-[0_8px_0_var(--edge)]">
          <div className="border-b-4 border-edge bg-primary px-6 py-3">
            <h1 className="font-display text-3xl italic font-black text-white [text-shadow:0_2px_0_var(--edge)]">
              Welcome back
            </h1>
          </div>

          <form action={formAction} noValidate className="flex flex-col gap-5 px-6 pb-7 pt-5">
            <p className="text-[#44506e]">Sign in to your tactical command center.</p>

            <div className="flex flex-col gap-2">
              <label htmlFor="login-email" className="text-sm font-semibold">
                Email address
              </label>
              <Input id="login-email" type="email" name="email" autoComplete="email" placeholder="you@example.com" />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="login-password" className="text-sm font-semibold">
                  Password
                </label>
                <a href="#" className="text-sm font-semibold text-[#b8431c] underline-offset-2 hover:underline">
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPw ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  onFocus={() => {
                    setTypingPw(true);
                    setTouched(true);
                  }}
                  onBlur={() => setTypingPw(false)}
                  className="pr-14"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  aria-pressed={showPw}
                  className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-[#44506e] hover:text-[#202d4d] focus-visible:outline-4 focus-visible:outline-ring"
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                    <circle cx="12" cy="12" r="3" />
                    {showPw && <path d="M4 4l16 16" />}
                  </svg>
                </button>
              </div>
            </div>

            {state?.error && (
              <div role="alert" className="rounded-xl border-[3px] border-[#c8102e] bg-[#fde8eb] px-4 py-3 text-sm font-semibold text-[#9b0c23]">
                {state.error}
              </div>
            )}

            <Button type="submit" disabled={pending} className="mt-1 w-full">
              {pending ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </div>

        <p className="text-center text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-semibold text-primary underline-offset-2 hover:underline">
            Create one
          </Link>
        </p>
      </div>
    </main>
  );
}
