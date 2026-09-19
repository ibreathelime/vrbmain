import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { strongPassword } from "@/lib/password";
import { PasswordStrength } from "@/components/PasswordStrength";
import { Spinner } from "@/components/Spinner";
import { X } from "lucide-react";
import { PasswordField } from "@/components/PasswordField";

export const Route = createFileRoute("/brand/")({
  component: BrandEntry,
});

function BrandEntry() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  if (loading)
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 text-sm text-muted-foreground">
        <Spinner /> Loading…
      </div>
    );

  if (user) {
    if (typeof window !== "undefined") {
      navigate({ to: "/brand/dashboard" });
    }
    return null;
  }

  return <BrandLogin />;
}

const signInSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(72),
});
const signUpSchema = z.object({
  email: z.string().trim().email().max(255),
  password: strongPassword,
});

function BrandLogin() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const close = () => {
    if (window.history.length > 1) history.back();
    else navigate({ to: "/" });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const schema = mode === "signin" ? signInSchema : signUpSchema;
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    const id = toast.loading(mode === "signin" ? "Signing you in…" : "Creating account…");
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          toast.error(error.message || "Connection problem.", { id });
          return;
        }
        toast.success("Welcome back", { id });
        navigate({ to: "/brand/dashboard" });
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/brand" },
        });
        if (error) {
          toast.error(error.message, { id });
          return;
        }
        toast.success("Check your inbox (and spam) for a confirmation link, then sign in.", {
          id,
          duration: 6000,
        });
        setMode("signin");
      }
    } catch {
      toast.error("Couldn't reach the server.", { id });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative mx-auto max-w-md px-6 py-12">
      <button
        onClick={close}
        aria-label="Close"
        className="absolute right-3 top-3 inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-surface"
      >
        <X className="size-5" strokeWidth={2} />
      </button>

      <h1 className="mt-4 text-2xl font-bold">
        {mode === "signin" ? "Brand Sign In" : "Create Brand Account"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Manage your verified brand on Vrbania — list ready-to-ship and made-to-order pieces, and
        fulfill orders.
      </p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none"
            required
          />
        </label>
        <div>
          <PasswordField
            label="Password"
            value={password}
            onChange={setPassword}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required
          />
          {mode === "signup" && <PasswordStrength password={password} />}
        </div>
        <button
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {loading ? (
            <>
              <Spinner /> Working…
            </>
          ) : mode === "signin" ? (
            "Sign In"
          ) : (
            "Create Account"
          )}
        </button>
        {mode === "signin" && (
          <p className="text-center text-sm">
            <Link
              to="/forgot-password"
              className="font-semibold text-primary underline-offset-2 hover:underline"
            >
              Forgot password?
            </Link>
          </p>
        )}
      </form>

      <p className="mt-4 text-center text-sm">
        {mode === "signin" ? "New brand?" : "Already have an account?"}{" "}
        <button
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="font-semibold text-primary underline"
        >
          {mode === "signin" ? "Create one" : "Sign in"}
        </button>
      </p>
      <p className="mt-6 text-center text-xs text-muted-foreground">
        Shopping for clothes?{" "}
        <Link to="/" className="underline">
          Go to consumer app
        </Link>
      </p>
    </div>
  );
}
