import { createFileRoute } from "@tanstack/react-router";

// Serves product covers from the product-media bucket (public buckets are blocked on this backend).
// Only that bucket is reachable, and its SELECT policy already allows anyone to read it.
export const Route = createFileRoute("/api/public/media/$")({
  staticData: { sitemap: false },
  server: { handlers: { GET: async ({ params }) => {
    const path = params._splat ?? "";
    if (!path || path.includes("..") || !/^[\w\-./]+$/.test(path)) return new Response("Not found", { status: 404 });
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const res = await fetch(`${process.env["SUPABASE_URL"]}/storage/v1/object/authenticated/product-media/${path}`, { headers: { apikey: key } });
    if (!res.ok || !res.body) return new Response("Not found", { status: 404 });
    return new Response(res.body, { headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/octet-stream",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    } });
  } } },
});
