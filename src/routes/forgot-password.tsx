import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";
import { Spinner } from "@/components/Spinner";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot password — Vrbania" },
      { name: "description", content: "Send a password reset link for your Vrbania account." },
    ],
  }),
  component: ForgotPasswordPage,
});

const schema = z.string().trim().email("Enter a valid email").max(255);

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(email);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    const id = toast.loading("Sending reset link…");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        toast.error(error.message, { id });
        return;
      }
      toast.success("Reset link sent. Check your email.", { id });
      setSent(true);
    } catch {
      toast.error("Couldn't reach the server. Try again.", { id });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-[430px] flex-col bg-background px-5 pt-16">
      <h1 className="text-center text-2xl font-bold">Forgot your password?</h1>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        Enter the email tied to your account and we'll send you a link to set a new password.
      </p>

      {sent ? (
        <div className="mt-10 rounded-2xl bg-surface p-6 text-center">
          <p className="text-sm">
            If <strong>{email}</strong> matches an account, a reset link is on its way.
          </p>
          <Link
            to="/sign-in"
            className="mt-4 inline-block text-sm font-semibold text-primary underline"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-10 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
              Email*
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm focus:border-primary focus:outline-none"
            />
          </label>
          <button
            disabled={loading}
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-4 text-base font-semibold text-primary-foreground disabled:opacity-60"
          >
            {loading ? (
              <>
                <Spinner /> Sending…
              </>
            ) : (
              "Send reset link"
            )}
          </button>
          <p className="text-center text-sm">
            Remembered it?{" "}
            <Link
              to="/sign-in"
              className="font-semibold text-[color:var(--color-heading)] underline-offset-2 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
