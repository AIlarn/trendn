import { describe, expect, it } from "vitest";
import { copyRatio, evaluateGates } from "@/lib/gates/gates";

describe("copyRatio", () => {
  it("is ~1 for copied text and ~0 for original text", () => {
    const src = "this blender crushes ice quickly and is easy to clean after every single use at home";
    expect(copyRatio(src, src)).toBe(1);
    expect(copyRatio("a completely different sentence about charging cables and braided nylon", src)).toBe(0);
  });
});

describe("evaluateGates", () => {
  const ok = {
    title: "T",
    hook: "H",
    descriptionMd: Array(160).fill("word").join(" ") + " unique",
    benefits: ["a", "b", "c"],
    sourceText: "nothing in common here",
    seoTitle: "Short title",
    seoDescription: "x".repeat(100),
    images: [{ alt: "a long alt text" }, { alt: "a long alt text" }, { alt: "a long alt text" }],
    imageRights: "OWN",
    priceMinor: 9900,
    priceFetchedAt: new Date(),
    outboundUrl: "https://partner.example/p/1",
    allowedHosts: ["partner.example"],
  };
  it("passes a complete product", () => expect(evaluateGates(ok).ok).toBe(true));
  it("blocks banned claims", () => expect(evaluateGates({ ...ok, hook: "100% safe miracle" }).ok).toBe(false));
  it("blocks missing image rights", () =>
    expect(evaluateGates({ ...ok, imageRights: null }).reasons).toContain(
      "image rights not confirmed by a human",
    ));
  it("blocks non-allowlisted hosts", () =>
    expect(evaluateGates({ ...ok, outboundUrl: "https://evil.example/x" }).ok).toBe(false));
  it("blocks stale prices", () =>
    expect(evaluateGates({ ...ok, priceFetchedAt: new Date(Date.now() - 72 * 3_600_000) }).ok).toBe(false));
  it("blocks supplier-copied text", () =>
    expect(
      evaluateGates({ ...ok, sourceText: Array(160).fill("word").join(" ") + " unique" }).ok,
    ).toBe(false));
});
