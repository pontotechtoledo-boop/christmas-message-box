import { describe, expect, it } from "vitest";
import { sitemapXML } from "@/lib/sitemap";
import { readAllSitemapPages } from "@/lib/sitemap-content.server";

describe("public sitemap", () => {
  it("continues after a short nonempty page", async () => {
    const offsets: number[] = [];
    const rows = await readAllSitemapPages(async (offset) => {
      offsets.push(offset);
      return { data: offset === 0 ? [{ slug: "first" }] : offset === 1 ? [{ slug: "second" }] : [], error: null };
    });
    expect(rows.map((row) => row.slug)).toEqual(["first", "second"]);
    expect(offsets).toEqual([0, 1, 2]);
  });
  it("fails instead of returning partial results when a later page fails", async () => {
    await expect(readAllSitemapPages(async (offset) => offset === 0 ? { data: [{ slug: "first" }], error: null } : { data: null, error: { message: "read failed" } })).rejects.toThrow("read failed");
  });
  it("omits invented modification dates and duplicate URLs", () => {
    const xml = sitemapXML("https://liriodoce.lovable.app", [{ path: "/produtos" }, { path: "/produtos" }]);
    expect(xml).not.toContain("lastmod");
    expect(xml.match(/<url>/g)).toHaveLength(1);
  });
});
