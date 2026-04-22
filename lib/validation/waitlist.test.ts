import { describe, it, expect } from "vitest";
import { waitlistSchema } from "./waitlist";

describe("waitlistSchema", () => {
  it("accepts a valid email with consent", () => {
    const result = waitlistSchema.safeParse({
      email: "test@example.com",
      consent: true,
    });
    expect(result.success).toBe(true);
  });

  it("rejects when consent is false", () => {
    const result = waitlistSchema.safeParse({
      email: "test@example.com",
      consent: false,
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid email format", () => {
    const result = waitlistSchema.safeParse({
      email: "niet-geldig",
      consent: true,
    });
    expect(result.success).toBe(false);
  });

  it("rejects missing fields", () => {
    const result = waitlistSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
