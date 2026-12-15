import type { StoreProduct } from "@/data/products";
export const SITE_URL = "https://liriodoce.lovable.app";
export const seoURL = (path: string) => new URL(path, SITE_URL).href;
export const seoJSON = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");
export function productSchema(product: StoreProduct) {
  return {
    "@context": "https://schema.org", "@type": "Product",
    name: product.name, description: product.shortDescription || product.description,
    url: seoURL(`/produto/${encodeURIComponent(product.slug)}`),
    ...(product.image ? { image: [seoURL(product.image)] } : {}),
    category: product.category, sku: product.id,
    brand: { "@type": "Brand", name: "Lírio Doce" },
    offers: {
      "@type": "Offer", price: product.price, priceCurrency: "BRL",
      availability: product.hasFile ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: seoURL(`/produto/${encodeURIComponent(product.slug)}`),
      seller: { "@type": "Organization", name: "Lírio Doce" },
    },
  };
}