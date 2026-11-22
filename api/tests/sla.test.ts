import { describe, expect, it } from "vitest";
import { computeDueAt, hoursRemaining, isOverdue } from "../src/sla.js";

const base = new Date("2026-11-02T09:00:00.000Z");

describe("SLA rules", () => {
  it("gives URGENT tickets 4 hours", () => {
    expect(computeDueAt("URGENT", base).toISOString()).toBe("2026-11-02T13:00:00.000Z");
  });

  it("gives HIGH tickets 8 hours", () => {
    expect(computeDueAt("HIGH", base).toISOString()).toBe("2026-11-02T17:00:00.000Z");
  });

  it("gives MEDIUM tickets 24 hours", () => {
    expect(computeDueAt("MEDIUM", base).toISOString()).toBe("2026-11-03T09:00:00.000Z");
  });

  it("gives LOW tickets 72 hours", () => {
    expect(computeDueAt("LOW", base).toISOString()).toBe("2026-11-05T09:00:00.000Z");
  });

  it("detects overdue tickets", () => {
    expect(isOverdue(new Date("2026-11-02T08:00:00.000Z"), base)).toBe(true);
    expect(isOverdue(new Date("2026-11-02T10:00:00.000Z"), base)).toBe(false);
  });

  it("reports remaining hours", () => {
    expect(hoursRemaining(new Date("2026-11-02T13:00:00.000Z"), base)).toBe(4);
  });
});
