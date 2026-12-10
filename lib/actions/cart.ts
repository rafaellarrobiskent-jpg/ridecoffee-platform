"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const addToCartSchema = z.object({
  businessId: z.string().uuid(),
  productId: z.string().uuid(),
  sizeId: z.string().uuid().nullable().optional(),
  quantity: z.number().int().min(1).max(50),
  sugarLevel: z.string().max(32).nullable().optional(),
  iceLevel: z.string().max(32).nullable().optional(),
  addonIds: z.array(z.string().uuid()).default([]),
  replaceExistingCart: z.boolean().default(false),
});

export type AddToCartResult =
  | { ok: true }
  | { ok: false; needsReplace?: boolean; existingBusinessName?: string; error: string };

export async function addToCartAction(input: z.input<typeof addToCartSchema>): Promise<AddToCartResult> {
  const parsed = addToCartSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid drink options." };
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user;
  if (!user) {
    return { ok: false, error: "Please sign in to add drinks to your pickup cart." };
  }

  const { data: business } = await supabase
    .from("businesses")
    .select("id, owner_id, status, name")
    .eq("id", parsed.data.businessId)
    .maybeSingle();

  if (!business || business.status !== "active") {
    return { ok: false, error: "This coffee shop is not currently accepting orders." };
  }

  if (business.owner_id === user.id) {
    return {
      ok: false,
      error: "You cannot place customer orders from your own coffee shop.",
    };
  }

  // Ensure cart row exists
  let { data: cart } = await supabase
    .from("carts")
    .select("id, business_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!cart) {
    const { data: created, error: createErr } = await supabase
      .from("carts")
      .insert({ user_id: user.id, business_id: parsed.data.businessId })
      .select("id, business_id")
      .single();

    if (createErr || !created) {
      return { ok: false, error: "Could not initialize your cart." };
    }
    cart = created;
  }

  if (cart.business_id && cart.business_id !== parsed.data.businessId) {
    const { count } = await supabase
      .from("cart_items")
      .select("id", { count: "exact", head: true })
      .eq("cart_id", cart.id);

    if ((count ?? 0) > 0 && !parsed.data.replaceExistingCart) {
      const { data: existingBiz } = await supabase
        .from("businesses")
        .select("name")
        .eq("id", cart.business_id)
        .maybeSingle();

      return {
        ok: false,
        needsReplace: true,
        existingBusinessName: existingBiz?.name ?? "another shop",
        error: `Your cart has items from ${existingBiz?.name ?? "another shop"}. Clear it to order from ${business.name}?`,
      };
    }

    await supabase.from("cart_items").delete().eq("cart_id", cart.id);
    await supabase
      .from("carts")
      .update({ business_id: parsed.data.businessId })
      .eq("id", cart.id);
  } else if (!cart.business_id) {
    await supabase
      .from("carts")
      .update({ business_id: parsed.data.businessId })
      .eq("id", cart.id);
  }

  const { error: insertErr } = await supabase.from("cart_items").insert({
    cart_id: cart.id,
    business_id: parsed.data.businessId,
    product_id: parsed.data.productId,
    size_id: parsed.data.sizeId ?? null,
    quantity: parsed.data.quantity,
    sugar_level: parsed.data.sugarLevel ?? null,
    ice_level: parsed.data.iceLevel ?? null,
    addon_ids: parsed.data.addonIds,
  });

  if (insertErr) {
    return { ok: false, error: insertErr.message };
  }

  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateCartItemQuantityAction(itemId: string, quantity: number) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "Authentication required." };

  const safeQty = Math.min(50, Math.max(0, Math.round(quantity)));
  if (safeQty === 0) {
    return removeCartItemAction(itemId);
  }

  const { error } = await supabase
    .from("cart_items")
    .update({ quantity: safeQty })
    .eq("id", itemId);

  if (error) return { error: error.message };
  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeCartItemAction(itemId: string) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "Authentication required." };

  const { data: cart } = await supabase
    .from("carts")
    .select("id")
    .eq("user_id", userData.user.id)
    .maybeSingle();

  const { error } = await supabase.from("cart_items").delete().eq("id", itemId);
  if (error) return { error: error.message };

  if (cart) {
    const { count } = await supabase
      .from("cart_items")
      .select("id", { count: "exact", head: true })
      .eq("cart_id", cart.id);

    if ((count ?? 0) === 0) {
      await supabase.from("carts").update({ business_id: null }).eq("id", cart.id);
    }
  }

  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function clearCartAction() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "Authentication required." };

  const { data: cart } = await supabase
    .from("carts")
    .select("id")
    .eq("user_id", userData.user.id)
    .maybeSingle();

  if (cart) {
    await supabase.from("cart_items").delete().eq("cart_id", cart.id);
    await supabase.from("carts").update({ business_id: null }).eq("id", cart.id);
  }

  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { ok: true };
}

export type PlaceOrderState = {
  error?: string;
};

export async function placePickupOrderAction(
  _prevState: PlaceOrderState,
  formData: FormData
): Promise<PlaceOrderState> {
  const startedAt = performance.now();
  const businessId = String(formData.get("businessId") ?? "");
  const promotionCode = String(formData.get("promotionCode") ?? "").trim() || null;
  const customerNote = String(formData.get("customerNote") ?? "").trim();

  if (!z.string().uuid().safeParse(businessId).success) {
    return { error: "Invalid shop selection." };
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect("/login?next=/cart");
  }

  const { data: bizOwnerCheck } = await supabase
    .from("businesses")
    .select("owner_id")
    .eq("id", businessId)
    .maybeSingle();

  if (bizOwnerCheck?.owner_id === userData.user.id) {
    return {
      error: "You cannot place customer orders from your own coffee shop.",
    };
  }

  const { data, error } = await supabase.rpc("create_pickup_order", {
    p_business_id: businessId,
    p_promotion_code: promotionCode,
    p_customer_note: customerNote,
  });

  if (error) {
    metric("orders.created", 1, { outcome: "error" });
    metric("orders.create_duration_ms", performance.now() - startedAt);
    return { error: error.message };
  }

  const created = Array.isArray(data) ? data[0] : data;
  metric("orders.created", 1, { outcome: "success" });
  metric("orders.create_duration_ms", performance.now() - startedAt);

  revalidatePath("/cart");
  revalidatePath("/orders");
  revalidatePath("/", "layout");

  if (created?.order_id) {
    redirect(`/orders/${created.order_id}?placed=1`);
  }
  redirect("/orders");
}
