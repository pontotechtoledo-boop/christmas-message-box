export type Review = { name: string; city?: string; text: string; rating: 1 | 2 | 3 | 4 | 5 };

// Only real customer testimonials supplied by the store owner. Keyed by product slug.
export const productReviews: Record<string, Review[]> = {
  "super-pacote-educativo-lirio-doce-papelaria": [
    { name: "Flávia", city: "Toledo, PR", rating: 5, text: "Gostei muito! Está ajudando muito a minha filha no aprendizado. Material extremamente pedagógico, muito legal." },
    { name: "Ana", city: "Brasília, DF", rating: 5, text: "Gostei muito, está ajudando demais os meus filhos no aprendizado." },
  ],
};

// Store guarantee in days; null hides the guarantee badge until the owner confirms one.
export const guaranteeDays: number | null = 7;
