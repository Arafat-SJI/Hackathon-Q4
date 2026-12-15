// Navigation for the signed-in shell. Matches the Stitch sidebar and dock.

export const sidebarNav = [
  { label: "Dashboard", href: "/dashboard", icon: "layout-dashboard", match: ["/dashboard"] },
  { label: "Patients", href: "/patients", icon: "users", match: ["/patients"] },
  { label: "Follow-ups", href: "/follow-ups", icon: "calendar-check", match: ["/follow-ups"] },
  { label: "Memory Search", href: "/search", icon: "search", match: ["/search"] },
  { label: "Audit Log", href: "/audit", icon: "history", match: ["/audit"] },
  { label: "Demo Walkthrough", href: "/demo", icon: "play-circle", match: ["/demo"] },
  { label: "Architecture", href: "/architecture", icon: "network", match: ["/architecture"] },
  { label: "Settings", href: "/settings/profile", icon: "settings", match: ["/settings"] },
];

export const mobileNav = [
  { label: "Dashboard", href: "/dashboard", icon: "layout-dashboard", match: ["/dashboard"] },
  { label: "Patients", href: "/patients", icon: "users", match: ["/patients"] },
  { label: "Follow-ups", href: "/follow-ups", icon: "calendar-check", match: ["/follow-ups"] },
  { label: "Search", href: "/search", icon: "search", match: ["/search"] },
];

// Destinations that sit behind the "More" item in the mobile dock.
export const moreNav = [
  { label: "Audit Log", href: "/audit", icon: "history", match: ["/audit"] },
  { label: "Demo Walkthrough", href: "/demo", icon: "play-circle", match: ["/demo"] },
  { label: "Architecture", href: "/architecture", icon: "network", match: ["/architecture"] },
  { label: "Settings", href: "/settings/profile", icon: "settings", match: ["/settings"] },
];

export function isActive(item, pathname) {
  return item.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export const currentUser = {
  name: "Dr. Karim Ahmed",
  role: "Doctor",
  avatar: "/images/avatar-dr-karim.jpg",
};
