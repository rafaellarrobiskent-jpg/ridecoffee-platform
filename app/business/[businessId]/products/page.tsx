import { Suspense } from "react";
import { requireBusinessAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  ProductsManager,
  type AddonOption,
  type CategoryOption,
  type ManagedProduct,
} from "@/components/business/products-manager";

async function ProductsPageContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  await requireBusinessAccess(businessId, "can_manage_products");
  const supabase = await createClient();

  const [
    { data: categories },
    { data: rawProducts },
    { data: sizes },
    { data: addons },
    { data: links },
  ] = await Promise.all([
    supabase
      .from("product_categories")
      .select("id, name, is_system")
      .or(`business_id.is.null,business_id.eq.${businessId}`)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("products")
      .select("*, category:product_categories(name)")
      .eq("business_id", businessId)
      .eq("is_archived", false)
      .order("created_at", { ascending: false }),
    supabase
      .from("product_sizes")
      .select("id, product_id, name, price_delta_cents")
      .eq("business_id", businessId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("product_addons")
      .select("id, name, price_cents")
      .eq("business_id", businessId)
      .order("name", { ascending: true }),
    supabase
      .from("product_addon_links")
      .select("product_id, addon_id")
      .eq("business_id", businessId),
  ]);

  const products: ManagedProduct[] = (rawProducts ?? []).map((p) => {
    const cat = Array.isArray(p.category) ? p.category[0] : p.category;
    return {
      id: p.id,
      name: p.name,
      price_cents: p.price_cents,
      category_id: p.category_id,
      categoryName: cat?.name ?? "Coffee",
      image_url: p.image_url,
      is_available: p.is_available,
      is_featured: p.is_featured,
      requires_recipe_inventory: p.requires_recipe_inventory,
      allow_customization: p.allow_customization,
      sizes: (sizes ?? []).filter((s) => s.product_id === p.id),
      linkedAddonIds: (links ?? [])
        .filter((l) => l.product_id === p.id)
        .map((l) => l.addon_id),
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">
          Product &amp; Menu Management
        </h1>
        <p className="text-sm text-muted">
          Add drinks, manage categories, configure sizes &amp; add-ons, and set
          availability.
        </p>
      </div>

      <ProductsManager
        businessId={businessId}
        categories={(categories ?? []) as CategoryOption[]}
        products={products}
        addons={(addons ?? []) as AddonOption[]}
      />
    </div>
  );
}

export default function BusinessProductsPage(props: {
  params: Promise<{ businessId: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface-muted" />}
    >
      <ProductsPageContent params={props.params} />
    </Suspense>
  );
}
