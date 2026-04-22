import { describe, it, expect } from "vitest";
import { formatCents, formatCentsRange } from "./currency";

describe("formatCents", () => {
  it("formats 2995 as €29,95", () => {
    expect(formatCents(2995)).toBe("€ 29,95");
  });
  it("formats 0 as €0,00", () => {
    expect(formatCents(0)).toBe("€ 0,00");
  });
  it("formats 250000 as €2.500,00", () => {
    expect(formatCents(250000)).toBe("€ 2.500,00");
  });
});

describe("formatCentsRange", () => {
  it("returns single value when min equals max", () => {
    expect(formatCentsRange(2995, 2995)).toBe("€ 29,95");
  });
  it("returns vanaf-prefix when min < max", () => {
    expect(formatCentsRange(1200, 4500)).toBe("vanaf € 12,00");
  });
});
