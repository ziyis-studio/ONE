import { expect, test } from "vitest";
import { parseMoney, shiftMonth } from "../src/lib/finance";
test("decimal input becomes exact integer cents and rejects ambiguous or excessive precision", () => {
  expect(parseMoney("0.10")).toBe(10);
  expect(parseMoney("0.20")).toBe(20);
  expect(parseMoney("1000000000.00")).toBe(100000000000);
  expect(parseMoney("-0.01", true)).toBe(-1);
  for (const v of [
    "NaN",
    "1e3",
    "1,000",
    "1.005",
    "-1",
    "Infinity",
    "1000000000.01",
    "",
  ])
    expect(parseMoney(v), v).toBeNull();
  expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  expect(shiftMonth("2026-01", -1)).toBe("2025-12");
});
