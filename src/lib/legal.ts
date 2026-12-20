/** Shared facts for the public legal pages. Change them here only. */
export const LEGAL = {
  company: "Fishtail Infosolutions",
  companyUrl: "https://fishtailinfosolutions.com",
  /** Must be an inbox someone reads: privacy and deletion requests go here. */
  contactEmail: "info@taskquay.com",
  updated: "December 20, 2026",
} as const;

export const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/delete-account", label: "Delete account" },
] as const;
