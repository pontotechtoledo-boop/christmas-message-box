export type Review = { name: string; city?: string; text: string; rating: 1 | 2 | 3 | 4 | 5 };

// Only real customer testimonials supplied by the store owner. Keyed by product slug.
export const productReviews: Record<string, Review[]> = {};

// Store guarantee in days; null hides the guarantee badge until the owner confirms one.
export const guaranteeDays: number | null = null;
