import { describe, expect, test } from "vitest";
import { CATEGORIES, formatPrice } from "../utils/format";

describe("formatPrice", () => {
  test("formate un prix en euros avec la virgule", () => {
    const result = formatPrice(89.9);

    expect(result).toContain("89,90");
    expect(result).toContain("€");
  });

  test("formate zéro", () => {
    expect(formatPrice(0)).toContain("0,00");
  });
});

describe("CATEGORIES", () => {
  test("contient les 8 catégories du catalogue", () => {
    expect(CATEGORIES).toHaveLength(8);
    expect(CATEGORIES).toContain("Réseau");
  });
});