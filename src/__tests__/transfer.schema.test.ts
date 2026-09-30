import { describe, it, expect } from "vitest";
import { TransferCreateSchema, TransferLineSchema } from "@/schemas/transfer.schema";

const DEP_A = "clxxxxxxxxxxxxxxxxxxxxxxx";
const DEP_B = "clyyyyyyyyyyyyyyyyyyyyyyyy";
const ART   = "clzzzzzzzzzzzzzzzzzzzzzzz";

describe("TransferLineSchema", () => {
  it("valide une ligne correcte", () => {
    const result = TransferLineSchema.parse({ articleId: ART, quantity: 5 });
    expect(result.quantity).toBe(5);
  });

  it("rejette une quantité à 0", () => {
    expect(() => TransferLineSchema.parse({ articleId: ART, quantity: 0 })).toThrow();
  });

  it("rejette une quantité négative", () => {
    expect(() => TransferLineSchema.parse({ articleId: ART, quantity: -3 })).toThrow();
  });

  it("rejette un articleId manquant", () => {
    expect(() => TransferLineSchema.parse({ quantity: 5 })).toThrow();
  });
});

describe("TransferCreateSchema", () => {
  const validTransfer = {
    fromLocationId: DEP_A,
    toLocationId:   DEP_B,
    lines: [{ articleId: ART, quantity: 3 }],
  };

  it("valide un transfert correct", () => {
    const result = TransferCreateSchema.parse(validTransfer);
    expect(result.fromLocationId).toBe(DEP_A);
    expect(result.toLocationId).toBe(DEP_B);
    expect(result.lines).toHaveLength(1);
  });

  it("rejette si source === destination", () => {
    expect(() =>
      TransferCreateSchema.parse({ ...validTransfer, toLocationId: DEP_A })
    ).toThrow("différents");
  });

  it("rejette si aucune ligne", () => {
    expect(() => TransferCreateSchema.parse({ ...validTransfer, lines: [] })).toThrow();
  });

  it("rejette si fromLocationId absent", () => {
    expect(() =>
      TransferCreateSchema.parse({ ...validTransfer, fromLocationId: undefined })
    ).toThrow();
  });

  it("rejette si toLocationId absent", () => {
    expect(() =>
      TransferCreateSchema.parse({ ...validTransfer, toLocationId: undefined })
    ).toThrow();
  });

  it("accepte plusieurs lignes", () => {
    const result = TransferCreateSchema.parse({
      ...validTransfer,
      lines: [
        { articleId: ART, quantity: 3 },
        { articleId: "claaaaaaaaaaaaaaaaaaaaaaa", quantity: 7 },
      ],
    });
    expect(result.lines).toHaveLength(2);
  });

  it("accepte notes optionnel", () => {
    const result = TransferCreateSchema.parse({ ...validTransfer, notes: "Réappro urgent" });
    expect(result.notes).toBe("Réappro urgent");
  });

  it("accepte sans notes", () => {
    const result = TransferCreateSchema.parse(validTransfer);
    expect(result.notes).toBeUndefined();
  });
});
