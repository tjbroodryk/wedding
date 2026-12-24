import type { DietaryNeed } from "@wedding/db";

/** In the order they're offered. */
export const DIETARY_LABELS: Record<DietaryNeed, string> = {
  vegetarian: "Vegetarian",
  vegan: "Vegan",
  pescatarian: "Pescatarian",
  gluten_free: "Gluten free",
  coeliac: "Coeliac",
};

export const DIETARY_NEEDS = Object.keys(DIETARY_LABELS) as DietaryNeed[];
