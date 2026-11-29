const priceFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

export const formatPrice = (value: number): string => priceFormatter.format(value);

export const CATEGORIES: string[] = [
  "Ordinateurs portables",
  "PC de bureau",
  "Composants",
  "Écrans",
  "Périphériques",
  "Stockage",
  "Réseau",
  "Accessoires",
];