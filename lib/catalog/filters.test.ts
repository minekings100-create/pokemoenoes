import { describe, it, expect } from "vitest";
import { parseShopFilters, stringifyShopFilters } from "./filters";

describe("parseShopFilters", () => {
  it("parses empty params to defaults", () => {
    const r = parseShopFilters(new URLSearchParams());
    expect(r).toEqual({
      q: null,
      type: null,
      sets: [],
      langs: [],
      minCents: null,
      maxCents: null,
      conditions: [],
      grades: [],
      inStockOnly: false,
      sort: "newest",
      page: 1,
    });
  });

  it("parses full url", () => {
    const p = new URLSearchParams(
      "q=char&type=single&set=obsidian-flames,151&lang=en,jp&min=10&max=200&condition=NM,LP&in_stock=1&sort=price_asc&page=3",
    );
    const r = parseShopFilters(p);
    expect(r.q).toBe("char");
    expect(r.type).toBe("single");
    expect(r.sets).toEqual(["obsidian-flames", "151"]);
    expect(r.langs).toEqual(["en", "jp"]);
    expect(r.minCents).toBe(1000);
    expect(r.maxCents).toBe(20000);
    expect(r.conditions).toEqual(["NM", "LP"]);
    expect(r.inStockOnly).toBe(true);
    expect(r.sort).toBe("price_asc");
    expect(r.page).toBe(3);
  });

  it("rejects invalid type", () => {
    const r = parseShopFilters(new URLSearchParams("type=badvalue"));
    expect(r.type).toBeNull();
  });

  it("clamps page to >= 1", () => {
    const r = parseShopFilters(new URLSearchParams("page=0"));
    expect(r.page).toBe(1);
  });
});

describe("stringifyShopFilters", () => {
  it("roundtrips empty", () => {
    const s = stringifyShopFilters({
      q: null, type: null, sets: [], langs: [], minCents: null, maxCents: null,
      conditions: [], grades: [], inStockOnly: false, sort: "newest", page: 1,
    });
    expect(s).toBe("");
  });

  it("includes only set params", () => {
    const s = stringifyShopFilters({
      q: null, type: "single", sets: ["obf"], langs: ["en"], minCents: 500, maxCents: null,
      conditions: ["NM"], grades: [], inStockOnly: true, sort: "price_desc", page: 2,
    });
    expect(s).toContain("type=single");
    expect(s).toContain("set=obf");
    expect(s).toContain("lang=en");
    expect(s).toContain("min=5");
    expect(s).toContain("condition=NM");
    expect(s).toContain("in_stock=1");
    expect(s).toContain("sort=price_desc");
    expect(s).toContain("page=2");
    expect(s).not.toContain("max=");
    expect(s).not.toContain("q=");
  });
});
