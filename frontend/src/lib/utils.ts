import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats a nutritionist's display name without fabricating a "Dr." doctorate prefix.
 * Preserves an explicit "Dr." prefix only if present in the practitioner's name.
 */
export function formatNutritionistName(fullName: string | undefined): string {
  if (!fullName) return "Nutritionist";

  const trimmed = fullName.trim().replaceAll("_", " ");
  if (!trimmed || trimmed.toLowerCase() === "nutritionist") {
    return "Nutritionist";
  }

  return trimmed
    .split(/\s+/)
    .map((part) => {
      if (/^dr\.?$/i.test(part)) return "Dr.";
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(" ");
}

/**
 * Formats a client's name by extracting the first name.
 */
export function formatClientName(fullName: string | undefined): string {
  if (!fullName) return "there";

  const cleanName = fullName.trim().replaceAll("_", " ");
  if (!cleanName) return "there";

  const parts = cleanName.split(/\s+/);
  return parts[0];
}
