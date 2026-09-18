import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";
import { strongPassword } from "@/lib/password";
import { PasswordStrength } from "@/components/PasswordStrength";
import { Spinner } from "@/components/Spinner";
import { MobileShell } from "@/components/MobileShell";
import { PasswordField } from "@/components/PasswordField";
import { PhoneInput } from "@/components/PhoneInput";
import { X } from "lucide-react";

export const Route = createFileRoute("/sign-up")({
  head: () => ({
    meta: [
      { title: "Create Account — Vrbania" },
      { name: "description", content: "Create your Vrbania account." },
    ],
  }),
  component: SignUpPage,
});

const schema = z.object({
  fullName: z.string().trim().min(2, "Name too short").max(100),
  email: z.string().trim().email("Enter a valid email").max(255),
  phone: z.string().trim().min(6, "Enter a valid phone").max(24),
  password: strongPassword,
});

function SignUpPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+234 ");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const close = () => {
    if (window.history.length > 1) history.back();
    else navigate({ to: "/" });
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ fullName, email, phone, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    const toastId = toast.loading("Creating your account…");
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: fullName, phone },
        },
      });
      if (error) {
        toast.error(error.message || "Connection problem.", { id: toastId });
        return;
      }
      toast.success("Account created. Check your email to verify.", { id: toastId });
      navigate({ to: "/sign-in" });
    } catch {
      toast.error("Couldn't reach the server.", { id: toastId });
    } finally {
      setLoading(false);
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

        <h1 className="mt-6 text-center text-2xl font-bold">Create Your Account</h1>
        <p className="mt-3 text-center text-sm">
          You have an account?{" "}
          <Link to="/sign-in" className="font-semibold text-[color:var(--color-heading)]">
            Sign in
          </Link>
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <Field
            label="Full Name"
            required
            value={fullName}
            onChange={setFullName}
            placeholder="John Olsen-Smith"
            autoComplete="name"
          />
          <Field
            label="Email"
            type="email"
            required
            value={email}
            onChange={setEmail}
            placeholder="you@vrbania.com"
            autoComplete="email"
          />
          <div>
            <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
              Phone Number <span className="text-destructive">*</span>
            </span>
            <PhoneInput value={phone} onChange={setPhone} required />
          </div>

          <div>
            <PasswordField
              label="Password"
              required
              value={password}
              onChange={setPassword}
              placeholder="At least 8 characters, mixed case + symbol"
              autoComplete="new-password"
            />
            <PasswordStrength password={password} />
          </div>

          <button
            disabled={loading}
            type="submit"
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-4 text-base font-semibold text-primary-foreground disabled:opacity-60"
          >
            {loading ? (
              <>
                <Spinner /> Creating account…
              </>
            ) : (
              "Sign Up"
            )}
          </button>
        </form>
      </div>
    </MobileShell>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  required,
  type = "text",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-[color:var(--color-heading)]">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </span>

      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        className="w-full rounded-xl border border-input bg-background px-4 py-3.5 text-sm focus:border-primary focus:outline-none"
      />
    </label>
  );
}
