import { createFileRoute, redirect } from "@tanstack/react-router";

// Saved Items page has been removed — Cart is the single destination.
export const Route = createFileRoute("/saved")({
  beforeLoad: () => {
    throw redirect({ to: "/bag" });
  },
  component: () => null,
});
