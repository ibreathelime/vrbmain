import { createFileRoute } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyProfile, updateMyProfile } from "@/lib/account.functions";
import { useAuth } from "@/lib/auth-context";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { ProfileAvatarUpload } from "@/components/ProfileAvatarUpload";

export const Route = createFileRoute("/account/profile")({
  component: AccountProfilePage,
});

function AccountProfilePage() {
  const { user, signOut } = useAuth();
  const portalHint =
    typeof window !== "undefined" ? sessionStorage.getItem("vrbania.portal") : null;
  const fetchProfile = useServerFn(getMyProfile);
  const saveProfile = useServerFn(updateMyProfile);
  const qc = useQueryClient();

  useEffect(() => {
    if (user) sessionStorage.setItem("vrbania.portal", "account");
  }, [user]);

  const profileQ = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => fetchProfile(),
    enabled: !!user,
    retry: 1,
  });
  const [form, setForm] = useState({ full_name: "", phone: "" });

  useEffect(() => {
    if (profileQ.data?.profile) {
      setForm({
        full_name: profileQ.data.profile.full_name ?? "",
        phone: profileQ.data.profile.phone ?? "",
      });
    }
  }, [profileQ.data?.profile]);

  const saveMut = useMutation({
    mutationFn: () => saveProfile({ data: form }),
    onSuccess: () => {
      toast.success("Profile updated");
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (portalHint && portalHint !== "account") {
    return (
      <MobileShell showSearch={false}>
        <div className="px-5 py-10 text-center">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <h1 className="text-xl font-bold">Switch accounts first</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Sign out of your current session before opening the user account area.
            </p>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                window.location.href = "/";
              }}
              className="mt-5 w-full rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
            >
              Sign out & continue
            </button>
          </div>
        </div>
      </MobileShell>
    );
  }

  if (!user) {
    return (
      <MobileShell showSearch={false}>
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">
          Please sign in to edit your profile.
        </div>
      </MobileShell>
    );
  }

  if (profileQ.isLoading) {
    return (
      <MobileShell showSearch={false}>
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">Loading profile…</div>
      </MobileShell>
    );
  }

  if (profileQ.isError) {
    return (
      <MobileShell showSearch={false}>
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">
          We couldn’t load your profile right now. Please try again.
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell showSearch={false}>
      <div className="px-5 pt-4 pb-28">
        <div className="sticky-page-header mb-6 flex items-center justify-center rounded-b-2xl px-1 py-2">
          <button onClick={() => history.back()} className="absolute left-0 p-1" aria-label="Back">
            <ArrowLeft className="size-6" strokeWidth={1.75} />
          </button>
          <h1 className="text-xl font-bold">Edit Profile</h1>
        </div>

        <div className="space-y-4">
          <ProfileAvatarUpload fullName={form.full_name || profileQ.data?.profile?.email} />
          <Field
            label="Full Name"
            value={form.full_name}
            onChange={(v) => setForm((f) => ({ ...f, full_name: v }))}
          />
          <Field
            label="Phone"
            value={form.phone}
            onChange={(v) => setForm((f) => ({ ...f, phone: v }))}
          />
          <div className="rounded-2xl border border-border bg-surface p-4 text-sm text-muted-foreground">
            Email:{" "}
            <span className="font-semibold text-foreground">
              {profileQ.data?.profile?.email ?? "—"}
            </span>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-border bg-background p-4">
        <button
          onClick={() => saveMut.mutate()}
          disabled={saveMut.isPending || profileQ.isLoading}
          className="w-full rounded-full bg-primary py-4 text-base font-semibold text-primary-foreground disabled:opacity-60"
        >
          {saveMut.isPending ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </MobileShell>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
        {label}
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm focus:border-primary focus:outline-none"
      />
    </label>
  );
}
