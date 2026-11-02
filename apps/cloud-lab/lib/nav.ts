export type NavItem = { href: string; label: string };

export const NAV_ITEMS: NavItem[] = [
  { href: "/sign-in", label: "Sign in" },
  { href: "/", label: "Dashboard" },
  { href: "/levels", label: "Levels" },
  { href: "/levels/new", label: "New level" },
  { href: "/levels/asu-alpha", label: "ASU Alpha" },
  { href: "/levels/asu-alpha/versions", label: "Versions" },
  { href: "/levels/asu-alpha/versions/v1", label: "Version v1" },
  { href: "/levels/asu-alpha/launch", label: "Launch" },
  { href: "/assets", label: "Assets" },
  { href: "/assets/asu-video", label: "ASU video" },
  { href: "/access", label: "Access" },
  { href: "/access/invite-demo", label: "Invite demo" },
  { href: "/runs", label: "Runs" },
  { href: "/runs/run-demo", label: "Run demo" },
  { href: "/accounts", label: "Accounts" },
  { href: "/accounts/admin", label: "Admin account" },
  { href: "/metrics", label: "Metrics" },
  { href: "/audit", label: "Audit" },
];
