import { describe, it, expect } from "vitest";
import { StockListQuerySchema } from "@/schemas/stock.schema";

describe("StockListQuerySchema", () => {
  it("applique les valeurs par défaut", () => {
    const result = StockListQuerySchema.parse({});
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(50);
    expect(result.locationId).toBeUndefined();
    expect(result.search).toBeUndefined();
    expect(result.alert).toBeUndefined();
  });

  it("coerce page et pageSize depuis des strings (URL params)", () => {
    const result = StockListQuerySchema.parse({ page: "3", pageSize: "20" });
    expect(result.page).toBe(3);
    expect(result.pageSize).toBe(20);
  });

  it("rejette page < 1", () => {
    expect(() => StockListQuerySchema.parse({ page: "0" })).toThrow();
  });

  it("rejette pageSize > 100", () => {
    expect(() => StockListQuerySchema.parse({ pageSize: "200" })).toThrow();
  });

  it("accepte les valeurs d'alerte valides", () => {
    expect(StockListQuerySchema.parse({ alert: "low" }).alert).toBe("low");
    expect(StockListQuerySchema.parse({ alert: "out" }).alert).toBe("out");
  });

  it("rejette une valeur d'alerte invalide", () => {
    expect(() => StockListQuerySchema.parse({ alert: "critical" })).toThrow();
  });

  it("accepte une recherche textuelle", () => {
    const result = StockListQuerySchema.parse({ search: "iPhone" });
    expect(result.search).toBe("iPhone");
  });
});
