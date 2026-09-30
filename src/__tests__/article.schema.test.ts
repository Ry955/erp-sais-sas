import { describe, it, expect } from "vitest";
import { ArticleCreateSchema, ArticleUpdateSchema, ArticleListQuerySchema } from "@/schemas/article.schema";

// Un article valide de référence pour les tests
const validArticle = {
  code: "ART-001",
  designation: "Imprimante HP LaserJet",
  taxRate: 20,
  purchasePrice: 150,
  salePrice: 249.99,
  minStock: 5,
  maxStock: 50,
};

describe("ArticleCreateSchema", () => {
  it("accepte un article valide complet", () => {
    const result = ArticleCreateSchema.safeParse(validArticle);
    expect(result.success).toBe(true);
  });

  it("accepte un article avec seulement les champs obligatoires", () => {
    const result = ArticleCreateSchema.safeParse({
      code: "ART-002",
      designation: "Souris sans fil",
    });
    expect(result.success).toBe(true);
  });

  it("refuse un code vide", () => {
    const result = ArticleCreateSchema.safeParse({ ...validArticle, code: "" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("vide");
  });

  it("refuse un code trop long (> 50 caractères)", () => {
    const result = ArticleCreateSchema.safeParse({
      ...validArticle,
      code: "A".repeat(51),
    });
    expect(result.success).toBe(false);
  });

  it("refuse une désignation manquante", () => {
    const result = ArticleCreateSchema.safeParse({ code: "ART-003" });
    expect(result.success).toBe(false);
  });

  it("refuse une TVA négative", () => {
    const result = ArticleCreateSchema.safeParse({ ...validArticle, taxRate: -1 });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("négative");
  });

  it("refuse une TVA supérieure à 100", () => {
    const result = ArticleCreateSchema.safeParse({ ...validArticle, taxRate: 101 });
    expect(result.success).toBe(false);
  });

  it("refuse un prix d'achat négatif", () => {
    const result = ArticleCreateSchema.safeParse({ ...validArticle, purchasePrice: -10 });
    expect(result.success).toBe(false);
  });

  it("refuse un prix de vente négatif", () => {
    const result = ArticleCreateSchema.safeParse({ ...validArticle, salePrice: -5 });
    expect(result.success).toBe(false);
  });

  it("refuse un stock minimum décimal", () => {
    const result = ArticleCreateSchema.safeParse({ ...validArticle, minStock: 2.5 });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("entier");
  });

  it("applique les valeurs par défaut", () => {
    const result = ArticleCreateSchema.safeParse({
      code: "ART-004",
      designation: "Câble USB",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.taxRate).toBe(20);
      expect(result.data.purchasePrice).toBe(0);
      expect(result.data.salePrice).toBe(0);
      expect(result.data.isActive).toBe(true);
    }
  });

  it("supprime les espaces en trop dans le code", () => {
    const result = ArticleCreateSchema.safeParse({
      ...validArticle,
      code: "  ART-001  ",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.code).toBe("ART-001");
    }
  });
});

describe("ArticleUpdateSchema", () => {
  it("accepte une mise à jour partielle (un seul champ)", () => {
    const result = ArticleUpdateSchema.safeParse({ salePrice: 299.99 });
    expect(result.success).toBe(true);
  });

  it("accepte un objet vide (aucune modification)", () => {
    const result = ArticleUpdateSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("refuse quand même un prix négatif", () => {
    const result = ArticleUpdateSchema.safeParse({ salePrice: -1 });
    expect(result.success).toBe(false);
  });
});

describe("ArticleListQuerySchema", () => {
  it("applique les valeurs par défaut (page 1, 20 résultats)", () => {
    const result = ArticleListQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.pageSize).toBe(20);
    }
  });

  it("accepte des filtres valides", () => {
    const result = ArticleListQuerySchema.safeParse({
      page: "2",
      pageSize: "50",
      search: "imprimante",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(2);
      expect(result.data.pageSize).toBe(50);
    }
  });

  it("refuse une pageSize supérieure à 100", () => {
    const result = ArticleListQuerySchema.safeParse({ pageSize: "200" });
    expect(result.success).toBe(false);
  });
});
