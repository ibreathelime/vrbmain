import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { toast } from "sonner";
import { z } from "zod";
import { Spinner } from "@/components/Spinner";
import { MobileShell } from "@/components/MobileShell";
import { X } from "lucide-react";

export const Route = createFileRoute("/sign-in")({
  validateSearch: (s: Record<string, unknown>) => ({
    redirect: (s.redirect as string) || "/",
  }),
  head: () => ({
    meta: [
      { title: "Sign in — Vrbania" },
      { name: "description", content: "Sign in to your Vrbania account." },
    ],
  }),
  component: SignInPage,
});

const schema = z.object({
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(1, "Enter your password").max(72),
});

function SignInPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const close = () => {
    if (window.history.length > 1) history.back();
    else navigate({ to: "/" });
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    const toastId = toast.loading("Signing you in…");
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        toast.error(error.message || "Couldn't sign in.", { id: toastId });
        return;
      }
      toast.success("Welcome back", { id: toastId });
      navigate({ to: search.redirect || "/" });
    } catch {
      toast.error("Connection problem. Please try again.", { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  const onGoogle = async () => {
    setGoogleLoading(true);
    const toastId = toast.loading("Opening Google…");
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error("Google sign-in failed", { id: toastId });
        return;
      }
      toast.dismiss(toastId);
      if (result.redirected) return;
      navigate({ to: search.redirect || "/" });
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <MobileShell showSearch={false} hideTabs>
      <div className="relative flex flex-col px-5 pt-6">
        <button
          onClick={close}
          aria-label="Close"
          className="absolute right-4 top-4 inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-surface"
        >
          <X className="size-5" strokeWidth={2} />
        </button>

        <h1 className="mt-6 text-center text-2xl font-bold">Sign in to your account</h1>
        <p className="mt-3 text-center text-sm">
          Don't have an account?{" "}
          <Link to="/sign-up" className="font-semibold text-[color:var(--color-heading)]">
            Sign Up
          </Link>
        </p>

        <form onSubmit={onSubmit} className="mt-10 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
              Email <span className="text-destructive">*</span>
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              placeholder="you@vrbania.com"
              required
              autoComplete="email"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
              Password <span className="text-destructive">*</span>
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </label>


          <button
            disabled={loading || googleLoading}
            type="submit"
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-4 text-base font-semibold text-primary-foreground disabled:opacity-60"
          >
            {loading ? (
              <>
                <Spinner /> Signing in…
              </>
            ) : (
              "Sign In"
            )}
          </button>
          <p className="text-center text-sm">
            <Link
              to="/forgot-password"
              className="font-semibold text-[color:var(--color-heading)] underline-offset-2 hover:underline"
            >
              Forgot password?
            </Link>
          </p>

          <p className="text-center text-sm font-bold">OR</p>

          <button
            type="button"
            disabled={loading || googleLoading}
            onClick={onGoogle}
            className="flex w-full items-center justify-center gap-3 rounded-full border-2 border-primary py-4 text-sm font-semibold disabled:opacity-60"
          >
            {googleLoading ? (
              <>
                <Spinner /> Opening Google…
              </>
            ) : (
              <>
                Sign In with Google <span className="font-display text-base font-bold">G</span>
              </>
            )}
          </button>
        </form>
      </div>
    </MobileShell>
  );
}
