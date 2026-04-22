import { describe, it, expect, vi } from "vitest";
import { checkAndRecordRateLimit } from "./rate-limit";
import type { SupabaseClient } from "@supabase/supabase-js";

function makeMockClient(existingCount: number) {
  const chain = {
    eq: vi.fn().mockReturnThis(),
    gte: vi.fn().mockResolvedValue({ count: existingCount, error: null }),
  };
  return {
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue(chain),
      insert: vi.fn().mockResolvedValue({ error: null }),
    }),
  } as unknown as SupabaseClient;
}

describe("checkAndRecordRateLimit", () => {
  it("allows the first request", async () => {
    const client = makeMockClient(0);
    const result = await checkAndRecordRateLimit(client, {
      ip: "1.2.3.4",
      route: "waitlist",
      limit: 5,
      windowSeconds: 60,
    });
    expect(result.allowed).toBe(true);
  });

  it("blocks when limit is reached", async () => {
    const client = makeMockClient(5);
    const result = await checkAndRecordRateLimit(client, {
      ip: "1.2.3.4",
      route: "waitlist",
      limit: 5,
      windowSeconds: 60,
    });
    expect(result.allowed).toBe(false);
  });

  it("allows when under limit", async () => {
    const client = makeMockClient(4);
    const result = await checkAndRecordRateLimit(client, {
      ip: "1.2.3.4",
      route: "waitlist",
      limit: 5,
      windowSeconds: 60,
    });
    expect(result.allowed).toBe(true);
  });
});
