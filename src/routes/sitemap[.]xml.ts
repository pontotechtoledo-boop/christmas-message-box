import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { isSitemapRouteIncluded, sitemapPathForLocation, sitemapStaticPaths, sitemapXML, type SitemapEntry } from "@/lib/sitemap";
import { readAllSitemapPages, sitemapPublicClient } from "@/lib/sitemap-content.server";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: { handlers: { GET: async () => {
    try {
      const router = await getRouterInstance();
      const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
      const sb = sitemapPublicClient();
      if (isSitemapRouteIncluded(router.routesById["/produto/$slug"])) {
        const products = await readAllSitemapPages((offset, end) => sb.from("products").select("slug").eq("status", "published").order("id").range(offset, end));
        for (const product of products) {
          const location = router.buildLocation({ to: "/produto/$slug", params: { slug: product.slug }, search: () => ({}), hash: "" });
          const path = sitemapPathForLocation(router, location, "/produto/$slug");
          if (path) entries.push({ path });
        }
      }
      if (isSitemapRouteIncluded(router.routesById["/categoria/$slug"])) {
        const categories = await readAllSitemapPages((offset, end) => sb.from("categories").select("slug").eq("is_active", true).order("id").range(offset, end));
        for (const category of categories) {
          const location = router.buildLocation({ to: "/categoria/$slug", params: { slug: category.slug }, search: () => ({}), hash: "" });
          const path = sitemapPathForLocation(router, location, "/categoria/$slug");
          if (path) entries.push({ path });
        }
      }
      return new Response(sitemapXML("https://liriodoce.lovable.app", entries), { headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" } });
    } catch (error) {
      console.error("Sitemap unavailable", error);
      return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Cache-Control": "no-store" } });
    }
  } } },
});