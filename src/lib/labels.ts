import type { Role, Team } from "@/lib/types";

export function roleLabel(role: Role): string {
  if (role === "owner_manager") return "Owner / Manager";
  if (role === "tl") return "Team lead";
  if (role === "admin") return "Admin";
  return "Employee";
}

export function teamLabel(team: Team): string {
  return team === "social_media" ? "Social media" : "SEO";
}

export function formatEstimatedTime(minutes: number | null | undefined): string {
  if (minutes == null || minutes <= 0) return "-";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}
