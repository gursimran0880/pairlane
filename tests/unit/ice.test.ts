import { expect, it } from "vitest";
import { classify } from "@/lib/ice";

it("classifies networks without over-claiming", () => {
  expect(classify(["1.1.1.1:5"], 2)).toBe("consistent");
  expect(classify(["1.1.1.1:5", "1.1.1.1:6"], 2)).toBe("varies");
  expect(classify([], 0)).toBe("blocked");
  expect(classify(["1.1.1.1:5"], 1)).toBe("unknown");
});
