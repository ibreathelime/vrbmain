import { createFileRoute } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { strongPassword } from "@/lib/password";
import { PasswordStrength } from "@/components/PasswordStrength";
import { toast } from "sonner";

export const Route = createFileRoute("/account/password")({
  component: AccountPasswordPage,
});

function AccountPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  const updatePassword = async () => {
    const parsed = strongPassword.safeParse(password);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("Password updated");
      setPassword("");
      setConfirm("");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <MobileShell showSearch={false}>
      <div className="px-5 pt-4 pb-28">
        <div className="relative mb-6 flex items-center justify-center">
          <button onClick={() => history.back()} className="absolute left-0 p-1" aria-label="Back">
            <ArrowLeft className="size-6" strokeWidth={1.75} />
          </button>
          <h1 className="text-xl font-bold">Change Password</h1>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-4 text-sm text-muted-foreground">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 size-5 text-primary" />
              <p>
                Change your password here directly. You only need <strong className="text-foreground">Forgot password</strong> if you can’t sign in at all.
              </p>
            </div>
          </div>
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
              New password
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm focus:border-primary focus:outline-none"
            />
          </label>
          <PasswordStrength password={password} />
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
              Confirm password
            </span>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm focus:border-primary focus:outline-none"
            />
          </label>
        </div>
      </div>

      <div className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-border bg-background p-4">
        <button
          onClick={updatePassword}
          disabled={saving}
          className="w-full rounded-full bg-primary py-4 text-base font-semibold text-primary-foreground disabled:opacity-60"
        >
          {saving ? "Updating…" : "Update Password"}
        </button>
      </div>
    </MobileShell>
  );
}
