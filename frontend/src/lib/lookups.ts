import api from "@/lib/api";

export interface LookupItem {
  id: number;
  name?: string;
  value?: string;
  label?: string;
  description?: string;
}

let lookupCache: {
  countries?: LookupItem[];
  goals?: LookupItem[];
  specializations?: LookupItem[];
  languages?: LookupItem[];
  activityLevels?: LookupItem[];
  diets?: LookupItem[];
} = {};

let bootstrapPromise: Promise<void> | null = null;

/**
 * Bootstrap lookup data once per app load.
 * Call this from the root layout or before rendering forms.
 * Caches results globally to avoid re-fetching.
 */
export async function bootstrapLookups(): Promise<void> {
  // If already bootstrapped, don't refetch
  if (Object.keys(lookupCache).length > 0) {
    return;
  }

  // If already in progress, wait for it to complete
  if (bootstrapPromise) {
    return bootstrapPromise;
  }

  bootstrapPromise = (async () => {
    try {
      const [countriesRes, goalsRes, specializationsRes, languagesRes, activityRes, dietsRes] = await Promise.all([
        api.get("/lookup/countries/").catch(() => ({ data: [] })),
        api.get("/lookup/goals/").catch(() => ({ data: [] })),
        api.get("/lookup/specializations/").catch(() => ({ data: [] })),
        api.get("/lookup/languages/").catch(() => ({ data: [] })),
        api.get("/lookup/activity-levels/").catch(() => ({ data: [] })),
        api.get("/lookup/diets/").catch(() => ({ data: [] })),
      ]);

      const extractData = (res: unknown): LookupItem[] => {
        if (!res || typeof res !== "object" || !("data" in res)) return [];
        const payload = (res as { data: unknown }).data;
        if (Array.isArray(payload)) return payload as LookupItem[];
        if (payload && typeof payload === "object") {
          const obj = payload as { results?: unknown; data?: unknown };
          if (Array.isArray(obj.results)) return obj.results as LookupItem[];
          if (Array.isArray(obj.data)) return obj.data as LookupItem[];
        }
        return [];
      };

      lookupCache = {
        countries: extractData(countriesRes),
        goals: extractData(goalsRes),
        specializations: extractData(specializationsRes),
        languages: extractData(languagesRes),
        activityLevels: extractData(activityRes),
        diets: extractData(dietsRes),
      };
    } catch (err) {
      console.error("Failed to bootstrap lookup data", err);
      // Continue with empty lookups rather than blocking the app
      lookupCache = {
        countries: [],
        goals: [],
        specializations: [],
        languages: [],
        activityLevels: [],
        diets: [],
      };
    } finally {
      bootstrapPromise = null;
    }
  })();

  return bootstrapPromise;
}

/**
 * Get cached countries list. Call bootstrapLookups() first.
 */
export function getCountries(): LookupItem[] {
  return lookupCache.countries || [];
}

/**
 * Get cached goals list. Call bootstrapLookups() first.
 */
export function getGoals(): LookupItem[] {
  return lookupCache.goals || [];
}

/**
 * Get cached specializations list. Call bootstrapLookups() first.
 */
export function getSpecializations(): LookupItem[] {
  return lookupCache.specializations || [];
}

/**
 * Get cached languages list. Call bootstrapLookups() first.
 */
export function getLanguages(): LookupItem[] {
  return lookupCache.languages || [];
}

/**
 * Get cached activity levels list. Call bootstrapLookups() first.
 */
export function getActivityLevels(): LookupItem[] {
  return lookupCache.activityLevels || [];
}

/**
 * Get cached diets list. Call bootstrapLookups() first.
 */
export function getDiets(): LookupItem[] {
  return lookupCache.diets || [];
}

/**
 * Clear the lookup cache (useful for testing or forcing a refresh).
 */
export function clearLookupCache(): void {
  lookupCache = {};
  bootstrapPromise = null;
}
