export type Review = { name: string; city?: string; text: string; rating: 1 | 2 | 3 | 4 | 5 };

// Depoimentos reais enviados pelo proprietário da loja.
export const storeReviews: Review[] = [
  { name: "Flávia", city: "Toledo, PR", rating: 5, text: "Gostei muito! Está ajudando muito a minha filha no aprendizado. Material extremamente pedagógico, muito legal." },
  { name: "Ana", city: "Brasília, DF", rating: 5, text: "Gostei muito, está ajudando demais os meus filhos no aprendizado." },
];

// Avaliações vinculadas a um produto específico. Não misturar com avaliações gerais da loja.
export const productReviews: Record<string, Review[]> = {
  "super-pacote-educativo-lirio-doce-papelaria": storeReviews,
};

// Store guarantee in days; null hides the guarantee badge until the owner confirms one.
export const guaranteeDays: number | null = 7;
