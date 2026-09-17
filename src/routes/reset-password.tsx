import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { strongPassword } from "@/lib/password";
import { PasswordStrength } from "@/components/PasswordStrength";
import { Spinner } from "@/components/Spinner";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — Vrbania" },
      { name: "description", content: "Choose a new password for your Vrbania account." },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Supabase puts ?type=recovery in hash. The client picks it up via onAuthStateChange.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
    });
    // Also check if a session is already established
    supabase.auth.getSession().then(({ data }) => { if (data.session) setReady(true); });
    return () => subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = strongPassword.safeParse(password);
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    if (password !== confirm) { toast.error("Passwords don't match"); return; }
    setLoading(true);
    const id = toast.loading("Updating password…");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) { toast.error(error.message, { id }); return; }
      toast.success("Password updated. Please sign in.", { id });
      await supabase.auth.signOut();
      navigate({ to: "/sign-in" });
    } catch {
      toast.error("Couldn't reach the server. Try again.", { id });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-[430px] flex-col bg-background px-5 pt-16">
      <h1 className="text-center text-2xl font-bold">Set a new password</h1>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        Pick something strong — at least 8 characters with mixed case, a number and a symbol.
      </p>

      {!ready ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Spinner /> Verifying reset link…
        </div>
      ) : (
        <form onSubmit={submit} className="mt-10 space-y-5">
          <div>
            <label className="block">
              <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">New password*</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password"
                className="w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm focus:border-primary focus:outline-none" />
            </label>
            <PasswordStrength password={password} />
          </div>
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">Confirm password*</span>
            <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password"
              className="w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm focus:border-primary focus:outline-none" />
          </label>
          <button disabled={loading} type="submit" className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-4 text-base font-semibold text-primary-foreground disabled:opacity-60">
            {loading ? (<><Spinner /> Saving…</>) : "Update password"}
          </button>
          <p className="text-center text-sm">
            <Link to="/sign-in" className="font-semibold text-[color:var(--color-heading)] underline-offset-2 hover:underline">Back to sign in</Link>
          </p>
        </form>
      )}
    </div>
  );
}
