import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/data/admin-pages", () => ({
  getAdminPagesSearch: vi.fn(async () => {
    throw new Error("search is down");
  }),
  getAdminPagesTraffic: vi.fn(async () => new Map([["/made-up", { visitors: 3, pageViews: 7 }]])),
  getAdminPagesPlay: vi.fn(async () => new Map()),
}));
vi.mock("@/lib/data/user", () => ({ requireAdmin: async () => {} }));
const { Pages } = await import("./pages");

describe("the page funnel when one source fails", () => {
  it("shows an error for the search columns and the other figures", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const html = renderToStaticMarkup(
      await Pages({ view: { range: "30", sort: "pageViews", descending: true, show: "all" } }),
    );
    expect(html).toContain("Search figures");
    expect(html).toContain('role="alert"');
    expect(html).toContain("/made-up");
    expect(html).toMatch(/<td[^>]*>Error<\/td>/);
    expect(html).toContain(">7<");
    expect(html).toContain(">3<");
  });
});
