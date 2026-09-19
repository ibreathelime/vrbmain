import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { deleteMyAccount } from "@/lib/account.functions";

export const Route = createFileRoute("/account/delete")({
  component: AccountDeletePage,
});

function AccountDeletePage() {
  const [confirm, setConfirm] = useState(false);
  const navigate = useNavigate();
  const deleteAccountFn = useServerFn(deleteMyAccount);
  const deleteMutation = useMutation({
    mutationFn: () => deleteAccountFn(),
    onSuccess: async () => {
      await supabase.auth.signOut();
      toast.success("Your account has been permanently deleted.");
      navigate({ to: "/" });
    },
    onError: (error: Error) => {
      toast.error(error.message || "Unable to delete account right now.");
    },
  });

  const handleDelete = () => {
    if (!confirm) {
      toast.error("Please confirm before continuing");
      return;
    }

    deleteMutation.mutate();
  };

  return (
    <MobileShell showSearch={false}>
      <div className="px-5 pt-4 pb-28">
        <div className="sticky-page-header mb-6 flex items-center justify-center rounded-b-2xl px-1 py-2">
          <button onClick={() => history.back()} className="absolute left-0 p-1" aria-label="Back">
            <ArrowLeft className="size-6" strokeWidth={1.75} />
          </button>
          <h1 className="text-xl font-bold">Delete Account</h1>
        </div>

        <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-5 text-destructive" />
            <div>
              <p className="text-sm font-semibold text-foreground">This action is serious.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                You can start account removal here, then finish the permanent deletion flow from
                your account settings area. There is a 30-day recovery window after submission.
              </p>
            </div>
          </div>
        </div>

        <label className="mt-5 flex items-start gap-3 rounded-2xl border border-border bg-surface p-4 text-sm">
          <input
            type="checkbox"
            checked={confirm}
            onChange={(e) => setConfirm(e.target.checked)}
            className="mt-1 size-4 accent-primary"
          />
          <span>I understand this begins the account deletion process and signs me out.</span>
        </label>
      </div>

      <div className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-border bg-background p-4">
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleteMutation.isPending}
          className="w-full rounded-full bg-destructive py-4 text-base font-semibold text-destructive-foreground disabled:opacity-60"
        >
          {deleteMutation.isPending ? "Processing…" : "Start Deletion"}
        </button>
      </div>
    </MobileShell>
  );
}
