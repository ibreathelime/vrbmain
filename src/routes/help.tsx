import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell } from "@/components/MobileShell";
import { ArrowLeft, Mail, MessageSquareText, ShieldQuestion } from "lucide-react";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help & Support — Vrbania" },
      { name: "description", content: "Get help with orders, returns, and account access." },
    ],
  }),
  component: HelpPage,
});

function HelpPage() {
  return (
    <MobileShell showSearch={false} hideTabs>
      <div className="px-5 pt-4 pb-24">
        <div className="relative mb-6 flex items-center justify-center">
          <button onClick={() => history.back()} className="absolute left-0 p-1" aria-label="Back">
            <ArrowLeft className="size-6" strokeWidth={1.75} />
          </button>
          <h1 className="text-xl font-bold">Help & Support</h1>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-center gap-3">
              <ShieldQuestion className="size-5 text-primary" />
              <p className="font-semibold text-foreground">Need help with an order or password?</p>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Use the support email below or reset your password if you’re locked out of your
              account.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-background p-4">
            <div className="flex items-center gap-3">
              <Mail className="size-5 text-primary" />
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Email support
                </p>
                <a
                  href="mailto:help@vrbania.com"
                  className="text-sm font-semibold text-foreground underline"
                >
                  help@vrbania.com
                </a>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-background p-4">
            <div className="flex items-center gap-3">
              <MessageSquareText className="size-5 text-primary" />
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Forgotten password
                </p>
                <Link
                  to="/forgot-password"
                  className="text-sm font-semibold text-foreground underline"
                >
                  Send reset link
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MobileShell>
  );
}
