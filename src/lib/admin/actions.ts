"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/require-admin";

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function createCategory(formData: FormData) {
  const supabase = await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const sortOrder = Number(formData.get("sortOrder") ?? 0);

  if (!name) redirect("/admin/categories?error=missing_name");

  const { error } = await supabase.from("categories").insert({
    name,
    slug: slugify(name),
    description: description || null,
    sort_order: Number.isFinite(sortOrder) ? sortOrder : 0,
  });

  if (error) redirect("/admin/categories?error=create_failed");
  revalidatePath("/admin/categories");
  revalidatePath("/store");
  redirect("/admin/categories?message=category_created");
}

export async function updateCategory(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const sortOrder = Number(formData.get("sortOrder") ?? 0);
  const isActive = formData.get("isActive") === "on";

  if (!id || !name) redirect("/admin/categories?error=invalid_category");

  const { error } = await supabase
    .from("categories")
    .update({
      name,
      slug: slugify(name),
      description: description || null,
      sort_order: Number.isFinite(sortOrder) ? sortOrder : 0,
      is_active: isActive,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) redirect("/admin/categories?error=update_failed");
  revalidatePath("/admin/categories");
  revalidatePath("/store");
  redirect("/admin/categories?message=category_updated");
}

export async function createProduct(formData: FormData) {
  const supabase = await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  const shortDescription = String(formData.get("shortDescription") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const categoryId = String(formData.get("categoryId") ?? "");
  const difficulty = String(formData.get("difficulty") ?? "beginner");
  const priceInr = Number(formData.get("priceInr") ?? 0);
  const discountPercent = Number(formData.get("discountPercent") ?? 0);
  const isFree = formData.get("isFree") === "on";
  const isFeatured = formData.get("isFeatured") === "on";
  const status = String(formData.get("status") ?? "draft");

  if (!title) redirect("/admin/products?error=missing_title");

  const { error } = await supabase.from("products").insert({
    title,
    slug: slugify(title),
    short_description: shortDescription || null,
    description: description || null,
    category_id: categoryId || null,
    difficulty_level: difficulty,
    price_inr: Number.isFinite(priceInr) ? Math.max(priceInr, 0) : 0,
    discount_percent: Number.isFinite(discountPercent)
      ? Math.min(Math.max(discountPercent, 0), 100)
      : 0,
    is_free: isFree,
    is_featured: isFeatured,
    status,
    published_at: status === "published" ? new Date().toISOString() : null,
  });

  if (error) redirect("/admin/products?error=create_failed");
  revalidatePath("/admin/products");
  revalidatePath("/store");
  redirect("/admin/products?message=product_created");
}

export async function updateProductStatus(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "draft");

  if (!id) redirect("/admin/products?error=invalid_product");

  const { error } = await supabase
    .from("products")
    .update({
      status,
      published_at: status === "published" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) redirect("/admin/products?error=status_failed");
  revalidatePath("/admin/products");
  revalidatePath("/store");
  redirect("/admin/products?message=status_updated");
}

export async function uploadProductFile(formData: FormData) {
  const supabase = await requireAdmin();
  const productId = String(formData.get("productId") ?? "");
  const file = formData.get("file");

  if (!productId || !(file instanceof File)) {
    redirect("/admin/products?error=invalid_file");
  }

  const allowedTypes = new Set([
    "application/pdf",
    "application/zip",
    "application/x-zip-compressed",
    "image/jpeg",
    "image/png",
    "image/webp",
  ]);

  if (!allowedTypes.has(file.type) || file.size > 25 * 1024 * 1024) {
    redirect("/admin/products?error=unsupported_file");
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const storagePath = `${productId}/${crypto.randomUUID()}-${safeName}`;
  const { error: uploadError } = await supabase.storage
    .from("skillory-product-files")
    .upload(storagePath, new Uint8Array(await file.arrayBuffer()), {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) redirect("/admin/products?error=upload_failed");

  const { error: metadataError } = await supabase
    .from("product_files")
    .insert({
      product_id: productId,
      name: file.name,
      storage_path: storagePath,
      file_type: file.type,
      file_size: file.size,
    });

  if (metadataError) {
    await supabase.storage
      .from("skillory-product-files")
      .remove([storagePath]);
    redirect("/admin/products?error=metadata_failed");
  }

  revalidatePath("/admin/products");
  redirect("/admin/products?message=file_uploaded");
}
