import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Spinner } from "@/components/Spinner";
import { Shield, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { adminFindUserByEmail, checkIsAdmin } from "@/lib/admin.functions";
import { useMutation, useQuery } from "@tanstack/react-query";

export const Route = createFileRoute("/admin/login")({
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [lookupEmail, setLookupEmail] = useState("");
  const [revealHelp, setRevealHelp] = useState(false);
  const findUser = useServerFn(adminFindUserByEmail);
  const fetchAdmin = useServerFn(checkIsAdmin);
  const adminQ = useQuery({ queryKey: ["is-admin"], queryFn: () => fetchAdmin(), enabled: !!user });
  const canClaim = user && adminQ.data && !adminQ.data.isAdmin && !adminQ.data.hasAnyAdmin;

  useEffect(() => {
    if (user) {
      setEmail(user.email ?? "");
    }
  }, [user]);

  const lookupMut = useMutation({
    mutationFn: (email: string) => findUser({ data: { email } }),
    onSuccess: (result) => {
      if (!result.user) {
        toast.error("No admin account was found for that email.");
        return;
      }
      toast.success(`Admin account found: ${result.user.email}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  useEffect(() => {
    if (user && adminQ.data?.isAdmin) navigate({ to: "/admin" });
  }, [user, adminQ.data?.isAdmin, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const id = toast.loading(mode === "signin" ? "Signing in…" : "Creating account…");
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          toast.error(error.message, { id });
          return;
        }
        toast.success("Welcome", { id });
        navigate({ to: "/admin" });
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/admin" },
        });
        if (error) {
          toast.error(error.message, { id });
          return;
        }
        toast.success("Account created — verify your email then sign in.", { id });
        setMode("signin");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm rounded-3xl border border-border bg-background p-8 shadow-xl">
        <div className="mb-6 flex items-center gap-2">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-foreground text-background">
            <Shield className="size-4" />
          </span>
          <div>
            <p className="text-xs text-muted-foreground">Vrbania</p>
            <p className="text-base font-bold tracking-tight">Super Admin Console</p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
            />
          </label>
          <button
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-foreground py-3 text-sm font-semibold text-background disabled:opacity-60"
          >
            {loading ? (
              <>
                <Spinner /> Working…
              </>
            ) : mode === "signin" ? (
              "Sign in"
            ) : (
              "Create account"
            )}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          {mode === "signin" ? "First time setup?" : "Already have an account?"}{" "}
          <button
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="font-semibold text-primary underline"
          >
            {mode === "signin" ? "Create account" : "Sign in"}
          </button>
        </p>
        <div className="mt-4 rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Admin recovery
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Current signed-in account: <span className="font-semibold text-foreground">{adminQ.data?.currentEmail ?? (email || "—")}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRevealHelp((v) => !v)}
              className="text-xs font-semibold text-primary underline"
            >
              {revealHelp ? "Hide" : "Need help?"}
            </button>
          </div>

          {revealHelp && (
            <div className="mt-3 space-y-3">
              {canClaim ? (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs text-foreground">
                  No super admin is assigned right now. Sign in with the account you want to own the platform, then continue to claim it from the next screen.
                </div>
              ) : null}
              <p className="text-xs text-muted-foreground">
                If an admin already exists, only that account can manage platform access. If none
                exists, the currently signed-in account can claim ownership.
              </p>
              {adminQ.data?.isAdmin && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!lookupEmail.trim()) return;
                    lookupMut.mutate(lookupEmail.trim());
                  }}
                  className="space-y-2"
                >
                  <input
                    type="email"
                    value={lookupEmail}
                    onChange={(e) => setLookupEmail(e.target.value)}
                    placeholder="Search an email"
                    className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-full border border-border py-2 text-xs font-semibold"
                  >
                    {lookupMut.isPending ? "Checking…" : "Check email"}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
        {canClaim ? (
          <button
            type="button"
            onClick={() => navigate({ to: "/admin" })}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground"
          >
            Continue to claim Super Admin <ArrowRight className="size-4" />
          </button>
        ) : null}
        <p className="mt-3 text-center text-xs text-muted-foreground">
          <Link to="/" className="underline">
            ← Back to store
          </Link>
        </p>
      </div>
    </div>
  );
}
