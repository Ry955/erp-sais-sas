import { describe, it, expect } from "vitest";
import { ReceptionCreateSchema, ReceptionLineSchema } from "@/schemas/reception.schema";

const validLine = {
  articleId: "clxxxxxxxxxxxxxxxxxxxxxxx",
  quantity:  10,
  unitPrice: 5.99,
};

const validReception = {
  supplierId: "clxxxxxxxxxxxxxxxxxxxxxxx",
  locationId: "clyyyyyyyyyyyyyyyyyyyyyyyy",
  lines: [validLine],
};

describe("ReceptionLineSchema", () => {
  it("valide une ligne correcte", () => {
    const result = ReceptionLineSchema.parse(validLine);
    expect(result.quantity).toBe(10);
    expect(result.unitPrice).toBe(5.99);
  });

  it("applique unitPrice = 0 par défaut", () => {
    const result = ReceptionLineSchema.parse({ ...validLine, unitPrice: undefined });
    expect(result.unitPrice).toBe(0);
  });

  it("rejette une quantité négative", () => {
    expect(() => ReceptionLineSchema.parse({ ...validLine, quantity: -1 })).toThrow();
  });

  it("rejette une quantité à 0", () => {
    expect(() => ReceptionLineSchema.parse({ ...validLine, quantity: 0 })).toThrow();
  });

  it("rejette un prix négatif", () => {
    expect(() => ReceptionLineSchema.parse({ ...validLine, unitPrice: -5 })).toThrow();
  });
});

describe("ReceptionCreateSchema", () => {
  it("valide une réception complète", () => {
    const result = ReceptionCreateSchema.parse(validReception);
    expect(result.lines).toHaveLength(1);
    expect(result.supplierId).toBe(validReception.supplierId);
  });

  it("accepte plusieurs lignes", () => {
    const result = ReceptionCreateSchema.parse({
      ...validReception,
      lines: [validLine, { ...validLine, articleId: "clzzzzzzzzzzzzzzzzzzzzzzz", quantity: 5 }],
    });
    expect(result.lines).toHaveLength(2);
  });

  it("rejette si aucune ligne", () => {
    expect(() => ReceptionCreateSchema.parse({ ...validReception, lines: [] })).toThrow();
  });

  it("rejette si supplierId absent", () => {
    expect(() => ReceptionCreateSchema.parse({ ...validReception, supplierId: undefined })).toThrow();
  });

  it("rejette si locationId absent", () => {
    expect(() => ReceptionCreateSchema.parse({ ...validReception, locationId: undefined })).toThrow();
  });

  it("accepte reference et notes optionnels", () => {
    const result = ReceptionCreateSchema.parse({
      ...validReception,
      reference: "BL-2024-001",
      notes: "Livraison partielle",
    });
    expect(result.reference).toBe("BL-2024-001");
    expect(result.notes).toBe("Livraison partielle");
  });

  it("accepte sans reference ni notes", () => {
    const result = ReceptionCreateSchema.parse(validReception);
    expect(result.reference).toBeUndefined();
    expect(result.notes).toBeUndefined();
  });
});
