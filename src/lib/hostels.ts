export const HOSTEL_GROUPS = [
  {
    label: "Boys Hostels",
    items: ["Zakir-A", "Zakir-B", "Zakir-C", "Zakir-D", "NC-1", "NC-2", "NC-3", "NC-4", "NC-5", "NC-6", "Govind", "Gobind", "Le Corbusier (LC)", "Gandhi", "Bose"],
  },
  {
    label: "Girls Hostels",
    items: ["Sukhna", "Tagore", "Shivalik", "Kalpana Chawla (KC)", "Sarojini", "Rani Laxmibai", "Mother Teresa"],
  },
  { label: "Off-Campus", items: ["PG / Flat (Kharar / Gharuan)", "Day Scholar"] },
] as const;

export const ALL_HOSTELS: string[] = HOSTEL_GROUPS.flatMap((g) => [...g.items]);

export const ALLOWED_DOMAINS = ["cuchd.in", "cumail.in"];
export function isCuEmail(email: string) {
  const parts = email.trim().toLowerCase().split("@");
  const [user, domain] = parts;
  return parts.length === 2 && !!user && !!domain && ALLOWED_DOMAINS.includes(domain);
}

export const CATEGORIES = [
  { id: "general", label: "General" },
  { id: "sos", label: "Urgent SOS" },
  { id: "confession", label: "Confession" },
  { id: "event", label: "Events/Fests" },
  { id: "afterhours", label: "After-Hours" },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];
