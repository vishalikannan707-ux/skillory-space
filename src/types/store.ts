export type StoreCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
};

export type StoreProduct = {
  id: string;
  title: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  category_id: string | null;
  difficulty_level: "beginner" | "intermediate" | "advanced";
  learning_outcomes: string[];
  contents_included: string[];
  cover_image_url: string | null;
  preview_image_urls: string[];
  price_inr: number;
  discount_percent: number;
  is_free: boolean;
  is_featured: boolean;
  categories: StoreCategory | null;
};
