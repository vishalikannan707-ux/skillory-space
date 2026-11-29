import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import type { StoreCategory, StoreProduct } from "@/types/store";

export type StoreFilters = {
  category?: string;
  level?: string;
  sort?: "featured" | "newest" | "price-low" | "price-high";
  search?: string;
};

type StoreQueryOptions = {
  freeOnly?: boolean;
};

type RawStoreProduct = Omit<StoreProduct, "categories"> & {
  categories: StoreCategory[] | StoreCategory | null;
};

function normalizeStoreProduct(raw: RawStoreProduct): StoreProduct {
  const categories = Array.isArray(raw.categories)
    ? raw.categories[0] ?? null
    : raw.categories;

  return { ...raw, categories };
}

export async function getStoreCategories(): Promise<StoreCategory[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id,name,slug,description,sort_order")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Could not load store categories:", error.message);
    return [];
  }
  return (data as StoreCategory[]) ?? [];
}

export async function getStoreProducts(
  filters: StoreFilters = {},
  options: StoreQueryOptions = {},
): Promise<StoreProduct[]> {
  if (!hasSupabaseConfig()) return [];

  const supabase = await createClient();
  let query = supabase
    .from("products")
    .select(
      "id,title,slug,short_description,description,category_id,difficulty_level,learning_outcomes,contents_included,cover_image_url,preview_image_urls,price_inr,discount_percent,is_free,is_featured,categories(id,name,slug,description,sort_order)",
    )
    .eq("status", "published");

  if (options.freeOnly) query = query.eq("is_free", true);
  if (filters.category) {
    const { data: category } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", filters.category)
      .maybeSingle();
    if (category) query = query.eq("category_id", category.id);
  }
  if (filters.level) query = query.eq("difficulty_level", filters.level);
  if (filters.search) {
    query = query.or(
      `title.ilike.%${filters.search}%,short_description.ilike.%${filters.search}%`,
    );
  }

  if (filters.sort === "price-low") query = query.order("price_inr", { ascending: true });
  else if (filters.sort === "price-high") query = query.order("price_inr", { ascending: false });
  else if (filters.sort === "featured") query = query.order("is_featured", { ascending: false });
  else query = query.order("published_at", { ascending: false });

  const { data, error } = await query;
  if (error) {
    console.error("Could not load store products:", error.message);
    return [];
  }
  return ((data ?? []) as unknown as RawStoreProduct[]).map(normalizeStoreProduct);
}

export function getFreeResources(): Promise<StoreProduct[]> {
  return getStoreProducts({}, { freeOnly: true });
}

export async function getStoreProduct(
  slug: string,
): Promise<StoreProduct | null> {
  if (!hasSupabaseConfig()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      "id,title,slug,short_description,description,category_id,difficulty_level,learning_outcomes,contents_included,cover_image_url,preview_image_urls,price_inr,discount_percent,is_free,is_featured,categories(id,name,slug,description,sort_order)",
    )
    .eq("status", "published")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("Could not load store product:", error.message);
    return null;
  }
  if (!data) return null;
  return normalizeStoreProduct(data as unknown as RawStoreProduct);
}
