"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireBusinessAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { slugify, validateUploadFile } from "@/lib/validators/common";

export type CatalogFormState = {
  error?: string;
  success?: string;
};

const productSchema = z.object({
  name: z.string().trim().min(1, "Product name is required.").max(120),
  pricePesos: z.coerce
    .number()
    .min(0, "Price cannot be negative.")
    .max(100000, "Price is too large."),
  categoryId: z.string().uuid("Select a valid category."),
});

export async function saveProductAction(
  businessId: string,
  productId: string | null,
  _prevState: CatalogFormState,
  formData: FormData
): Promise<CatalogFormState> {
  const access = await requireBusinessAccess(businessId, "can_manage_products");
  if (access.business.status === "closed") {
    return { error: "Closed businesses cannot modify products." };
  }

  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    pricePesos: formData.get("pricePesos"),
    categoryId: formData.get("categoryId"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid product fields." };
  }

  const priceCents = Math.round(parsed.data.pricePesos * 100);
  const isAvailable = formData.get("isAvailable") === "on";
  const isFeatured = formData.get("isFeatured") === "on";
  const requiresRecipeInventory = formData.get("requiresRecipeInventory") === "on";
  const allowCustomization = formData.get("allowCustomization") === "on";

  const supabase = await createClient();

  const { data: validCategory } = await supabase
    .from("product_categories")
    .select("id")
    .eq("id", parsed.data.categoryId)
    .or(`business_id.is.null,business_id.eq.${businessId}`)
    .maybeSingle();

  if (!validCategory) {
    return { error: "Selected category does not belong to this business." };
  }

  let imageUrl: string | undefined;

  const imageFile = formData.get("image");
  if (imageFile instanceof File && imageFile.size > 0) {
    const check = validateUploadFile(imageFile, "image");
    if (!check.ok) return { error: check.error };
    const ext = imageFile.name.split(".").pop()?.toLowerCase() || "png";
    const path = `${businessId}/prod-${Date.now()}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from("product-images")
      .upload(path, imageFile, { contentType: imageFile.type, upsert: true });
    if (uploadErr) return { error: `Image upload failed: ${uploadErr.message}` };
    imageUrl = supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
  }

  if (productId) {
    const payload: Record<string, unknown> = {
      name: parsed.data.name,
      price_cents: priceCents,
      category_id: parsed.data.categoryId,
      is_available: isAvailable,
      is_featured: isFeatured,
      requires_recipe_inventory: requiresRecipeInventory,
      allow_customization: allowCustomization,
    };
    if (imageUrl) payload.image_url = imageUrl;

    const { error } = await supabase
      .from("products")
      .update(payload)
      .eq("id", productId)
      .eq("business_id", businessId);

    if (error) return { error: error.message };
  } else {
    const { data: created, error } = await supabase
      .from("products")
      .insert({
        business_id: businessId,
        name: parsed.data.name,
        price_cents: priceCents,
        category_id: parsed.data.categoryId,
        image_url: imageUrl ?? null,
        is_available: isAvailable,
        is_featured: isFeatured,
        requires_recipe_inventory: requiresRecipeInventory,
        allow_customization: allowCustomization,
      })
      .select("id")
      .single();

    if (error || !created) {
      return { error: error?.message ?? "Could not create product." };
    }

    await supabase.from("product_customization_rules").insert({
      product_id: created.id,
      business_id: businessId,
      allow_sugar_level: true,
      allow_ice_level: true,
    });
  }

  revalidatePath(`/business/${businessId}/products`);
  revalidatePath(`/shops/${access.business.slug}`);
  revalidatePath("/");
  return { success: productId ? "Product updated." : "Product created." };
}

export async function archiveOrDeleteProductAction(
  businessId: string,
  productId: string
) {
  const access = await requireBusinessAccess(businessId, "can_manage_products");
  const supabase = await createClient();

  const { count } = await supabase
    .from("order_items")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId)
    .eq("business_id", businessId);

  if ((count ?? 0) > 0) {
    const { error } = await supabase
      .from("products")
      .update({ is_archived: true, is_available: false })
      .eq("id", productId)
      .eq("business_id", businessId);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", productId)
      .eq("business_id", businessId);
    if (error) return { error: error.message };
  }

  revalidatePath(`/business/${businessId}/products`);
  revalidatePath(`/shops/${access.business.slug}`);
  revalidatePath("/");
  return { ok: true };
}

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be 2-60 characters.")
    .max(60, "Category name must be 2-60 characters."),
  menuGroup: z.enum(["drinks", "food"]).default("drinks"),
});

export async function createCustomCategoryAction(
  businessId: string,
  _prevState: CatalogFormState,
  formData: FormData
): Promise<CatalogFormState> {
  const access = await requireBusinessAccess(businessId, "can_manage_products");
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    menuGroup: formData.get("menuGroup") || "drinks",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid category." };
  }

  const { name, menuGroup } = parsed.data;
  const slug = slugify(name);
  if (!slug) {
    return { error: "Category name must include letters or numbers." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("product_categories").insert({
    business_id: businessId,
    name,
    slug,
    is_system: false,
    menu_group: menuGroup,
    sort_order: menuGroup === "drinks" ? 50 : 100,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: `A category named "${name}" already exists for this shop.` };
    }
    return { error: error.message };
  }

  revalidatePath(`/business/${businessId}/products`);
  revalidatePath(`/shops/${access.business.slug}`);
  return { success: `Category "${name}" added under ${menuGroup === "food" ? "Food" : "Drinks"}.` };
}

export async function renameCustomCategoryAction(
  businessId: string,
  categoryId: string,
  name: string,
  menuGroup: "drinks" | "food"
): Promise<CatalogFormState> {
  const access = await requireBusinessAccess(businessId, "can_manage_products");
  const parsed = categorySchema.safeParse({ name, menuGroup });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid category name." };
  }

  const slug = slugify(parsed.data.name);
  if (!slug) {
    return { error: "Category name must include letters or numbers." };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("product_categories")
    .select("id, is_system, business_id")
    .eq("id", categoryId)
    .eq("business_id", businessId)
    .maybeSingle();

  if (!existing || existing.is_system) {
    return { error: "Only custom categories belonging to this business can be renamed." };
  }

  const { error } = await supabase
    .from("product_categories")
    .update({
      name: parsed.data.name,
      slug,
      menu_group: parsed.data.menuGroup,
    })
    .eq("id", categoryId)
    .eq("business_id", businessId)
    .eq("is_system", false);

  if (error) {
    if (error.code === "23505") {
      return {
        error: `A category named "${parsed.data.name}" already exists for this shop.`,
      };
    }
    return { error: error.message };
  }

  revalidatePath(`/business/${businessId}/products`);
  revalidatePath(`/shops/${access.business.slug}`);
  return { success: `Category renamed to "${parsed.data.name}".` };
}

export async function deleteCustomCategoryAction(
  businessId: string,
  categoryId: string
): Promise<CatalogFormState> {
  const access = await requireBusinessAccess(businessId, "can_manage_products");
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("product_categories")
    .select("id, name, is_system, business_id")
    .eq("id", categoryId)
    .eq("business_id", businessId)
    .maybeSingle();

  if (!existing || existing.is_system) {
    return { error: "System categories cannot be deleted." };
  }

  const { count } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("business_id", businessId)
    .eq("category_id", categoryId);

  if ((count ?? 0) > 0) {
    return {
      error: `Cannot delete "${existing.name}" because ${count} product(s) are assigned to it. Reassign those products first.`,
    };
  }

  const { error } = await supabase
    .from("product_categories")
    .delete()
    .eq("id", categoryId)
    .eq("business_id", businessId)
    .eq("is_system", false);

  if (error) return { error: error.message };

  revalidatePath(`/business/${businessId}/products`);
  revalidatePath(`/shops/${access.business.slug}`);
  return { success: `Category "${existing.name}" deleted.` };
}

export async function addProductSizeAction(
  businessId: string,
  productId: string,
  name: string,
  priceDeltaPesos: number
) {
  const access = await requireBusinessAccess(businessId, "can_manage_products");
  if (!name.trim()) return { error: "Size name is required." };

  const supabase = await createClient();
  const { error } = await supabase.from("product_sizes").insert({
    business_id: businessId,
    product_id: productId,
    name: name.trim(),
    price_delta_cents: Math.round(priceDeltaPesos * 100),
    is_available: true,
  });

  if (error) return { error: error.message };
  revalidatePath(`/business/${businessId}/products`);
  revalidatePath(`/shops/${access.business.slug}`);
  return { ok: true };
}

export async function deleteProductSizeAction(businessId: string, sizeId: string) {
  const access = await requireBusinessAccess(businessId, "can_manage_products");
  const supabase = await createClient();
  const { error } = await supabase
    .from("product_sizes")
    .delete()
    .eq("id", sizeId)
    .eq("business_id", businessId);

  if (error) return { error: error.message };
  revalidatePath(`/business/${businessId}/products`);
  revalidatePath(`/shops/${access.business.slug}`);
  return { ok: true };
}

export async function createAddonAction(
  businessId: string,
  name: string,
  pricePesos: number
) {
  const access = await requireBusinessAccess(businessId, "can_manage_products");
  if (!name.trim()) return { error: "Add-on name is required." };

  const supabase = await createClient();
  const { error } = await supabase.from("product_addons").insert({
    business_id: businessId,
    name: name.trim(),
    price_cents: Math.max(0, Math.round(pricePesos * 100)),
    is_available: true,
  });

  if (error) return { error: error.message };
  revalidatePath(`/business/${businessId}/products`);
  revalidatePath(`/shops/${access.business.slug}`);
  return { ok: true };
}

export async function toggleProductAddonLinkAction(
  businessId: string,
  productId: string,
  addonId: string,
  linked: boolean
) {
  const access = await requireBusinessAccess(businessId, "can_manage_products");
  const supabase = await createClient();

  if (linked) {
    const { error } = await supabase.from("product_addon_links").upsert({
      business_id: businessId,
      product_id: productId,
      addon_id: addonId,
    });
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("product_addon_links")
      .delete()
      .eq("business_id", businessId)
      .eq("product_id", productId)
      .eq("addon_id", addonId);
    if (error) return { error: error.message };
  }

  revalidatePath(`/business/${businessId}/products`);
  revalidatePath(`/shops/${access.business.slug}`);
  return { ok: true };
}
