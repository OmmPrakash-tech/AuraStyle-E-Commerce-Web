import api from "./api";
import { Product } from "../types";
export function imageUrl(value?: string) {
  if (!value) return "/placeholder.svg";
  if (/^https:\/\//.test(value) || value.startsWith("/uploads/")) return value;
  if (value.startsWith("uploads/")) return "/" + value;
  return "/placeholder.svg";
}
export function normalizeProduct(p: Product): Product {
  return {
    ...p,
    brand: p.brand || "AuraStyle",
    description: p.description || "",
    images: p.images?.length ? p.images.map(imageUrl) : ["/placeholder.svg"],
    details: p.details || [],
    sizes: p.sizes || [],
    colors: p.colors || [],
  };
}
export async function getProduct(id: number) {
  return normalizeProduct((await api.get(`/products/${id}`)).data);
}
export async function getProducts(
  params: Record<string, unknown> = {},
): Promise<Product[]> {
  return (
    await api.get("/products", { params: { limit: 100, ...params } })
  ).data.items.map(normalizeProduct);
}
export async function listProducts(
  params: Record<string, unknown>,
  signal?: AbortSignal,
) {
  const { data } = await api.get("/products", { params, signal });
  return { ...data, items: data.items.map(normalizeProduct) };
}
