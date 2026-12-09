export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      business_memberships: {
        Row: {
          business_id: string
          created_at: string
          id: string
          invited_by: string | null
          permissions: NonNullable<Json>
          role: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          invited_by?: string | null
          permissions?: NonNullable<Json>
          role: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          invited_by?: string | null
          permissions?: NonNullable<Json>
          role?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_memberships_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_memberships_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_ownership_transfers: {
        Row: {
          accepted_at: string | null
          business_id: string
          created_at: string
          expires_at: string
          from_owner_id: string
          id: string
          status: string
          to_email: string
          to_user_id: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          business_id: string
          created_at?: string
          expires_at: string
          from_owner_id: string
          id?: string
          status?: string
          to_email: string
          to_user_id?: string | null
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          business_id?: string
          created_at?: string
          expires_at?: string
          from_owner_id?: string
          id?: string
          status?: string
          to_email?: string
          to_user_id?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_ownership_transfers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_ownership_transfers_from_owner_id_fkey"
            columns: ["from_owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_ownership_transfers_to_user_id_fkey"
            columns: ["to_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          address: string
          closed_at: string | null
          contact_email: string
          cover_image_url: string | null
          created_at: string
          description: string
          id: string
          logo_url: string | null
          name: string
          operating_hours: NonNullable<Json>
          owner_id: string
          phone: string
          slug: string
          status: string
          tagline: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          closed_at?: string | null
          contact_email?: string
          cover_image_url?: string | null
          created_at?: string
          description?: string
          id?: string
          logo_url?: string | null
          name: string
          operating_hours?: NonNullable<Json>
          owner_id: string
          phone?: string
          slug: string
          status?: string
          tagline?: string
          updated_at?: string
        }
        Update: {
          address?: string
          closed_at?: string | null
          contact_email?: string
          cover_image_url?: string | null
          created_at?: string
          description?: string
          id?: string
          logo_url?: string | null
          name?: string
          operating_hours?: NonNullable<Json>
          owner_id?: string
          phone?: string
          slug?: string
          status?: string
          tagline?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "businesses_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cart_items: {
        Row: {
          addon_ids: string[]
          business_id: string
          cart_id: string
          created_at: string
          ice_level: string | null
          id: string
          product_id: string
          quantity: number
          size_id: string | null
          sugar_level: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          addon_ids?: string[]
          business_id: string
          cart_id: string
          created_at?: string
          ice_level?: string | null
          id?: string
          product_id: string
          quantity: number
          size_id?: string | null
          sugar_level?: string | null
          updated_at?: string
        }
        Update: {
          addon_ids?: string[]
          business_id?: string
          cart_id?: string
          created_at?: string
          ice_level?: string | null
          id?: string
          product_id?: string
          quantity?: number
          size_id?: string | null
          sugar_level?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_product_fkey"
            columns: ["product_id", "business_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "cart_items_size_fkey"
            columns: ["size_id", "business_id"]
            isOneToOne: false
            referencedRelation: "product_sizes"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      carts: {
        Row: {
          business_id: string | null
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          business_id?: string | null
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "carts_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_participations: {
        Row: {
          business_id: string
          completed_at: string | null
          event_id: string
          id: string
          joined_at: string
          progress_value: number
          reward_granted: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          completed_at?: string | null
          event_id: string
          id?: string
          joined_at?: string
          progress_value?: number
          reward_granted?: boolean
          user_id: string
        }
        Update: {
          business_id?: string
          completed_at?: string | null
          event_id?: string
          id?: string
          joined_at?: string
          progress_value?: number
          reward_granted?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_participations_event_fkey"
            columns: ["event_id", "business_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "event_participations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          business_id: string
          created_at: string
          description: string
          ends_at: string
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          requirement_type: string
          requirement_value: number
          reward_border_id: string | null
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          description?: string
          ends_at: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          requirement_type?: string
          requirement_value?: number
          reward_border_id?: string | null
          starts_at: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          description?: string
          ends_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          requirement_type?: string
          requirement_value?: number
          reward_border_id?: string | null
          starts_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_reward_border_id_fkey"
            columns: ["reward_border_id"]
            isOneToOne: false
            referencedRelation: "profile_borders"
            referencedColumns: ["id"]
          },
        ]
      }
      ingredients: {
        Row: {
          business_id: string
          created_at: string
          current_quantity: number
          id: string
          low_stock_threshold: number
          name: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          current_quantity?: number
          id?: string
          low_stock_threshold?: number
          name: string
          unit: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          current_quantity?: number
          id?: string
          low_stock_threshold?: number
          name?: string
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ingredients_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_transactions: {
        Row: {
          business_id: string
          created_at: string
          created_by: string | null
          delta_quantity: number
          id: string
          ingredient_id: string
          note: string
          order_id: string | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          created_by?: string | null
          delta_quantity: number
          id?: string
          ingredient_id: string
          note?: string
          order_id?: string | null
          reason: string
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string | null
          delta_quantity?: number
          id?: string
          ingredient_id?: string
          note?: string
          order_id?: string | null
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_transactions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_transactions_ingredient_fkey"
            columns: ["ingredient_id", "business_id"]
            isOneToOne: false
            referencedRelation: "ingredients"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "inventory_transactions_order_fkey"
            columns: ["order_id", "business_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      order_item_addons: {
        Row: {
          addon_id: string
          addon_name_snapshot: string
          addon_price_cents: number
          business_id: string
          id: string
          order_item_id: string
        }
        ComputedFields: never
        Insert: {
          addon_id: string
          addon_name_snapshot: string
          addon_price_cents: number
          business_id: string
          id?: string
          order_item_id: string
        }
        Update: {
          addon_id?: string
          addon_name_snapshot?: string
          addon_price_cents?: number
          business_id?: string
          id?: string
          order_item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_item_addons_addon_fkey"
            columns: ["addon_id", "business_id"]
            isOneToOne: false
            referencedRelation: "product_addons"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "order_item_addons_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          business_id: string
          created_at: string
          ice_level: string | null
          id: string
          line_total_cents: number
          order_id: string
          product_id: string
          product_name_snapshot: string
          quantity: number
          size_delta_cents: number
          size_id: string | null
          size_name_snapshot: string | null
          sugar_level: string | null
          unit_base_price_cents: number
          unit_total_cents: number
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          ice_level?: string | null
          id?: string
          line_total_cents: number
          order_id: string
          product_id: string
          product_name_snapshot: string
          quantity: number
          size_delta_cents?: number
          size_id?: string | null
          size_name_snapshot?: string | null
          sugar_level?: string | null
          unit_base_price_cents: number
          unit_total_cents: number
        }
        Update: {
          business_id?: string
          created_at?: string
          ice_level?: string | null
          id?: string
          line_total_cents?: number
          order_id?: string
          product_id?: string
          product_name_snapshot?: string
          quantity?: number
          size_delta_cents?: number
          size_id?: string | null
          size_name_snapshot?: string | null
          sugar_level?: string | null
          unit_base_price_cents?: number
          unit_total_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_fkey"
            columns: ["order_id", "business_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "order_items_product_fkey"
            columns: ["product_id", "business_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "order_items_size_fkey"
            columns: ["size_id", "business_id"]
            isOneToOne: false
            referencedRelation: "product_sizes"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      order_payments: {
        Row: {
          amount_cents: number
          business_id: string
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          id: string
          method: string
          order_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          business_id: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          method?: string
          order_id: string
          status?: string
        }
        Update: {
          amount_cents?: number
          business_id?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          method?: string
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_payments_confirmed_by_fkey"
            columns: ["confirmed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_payments_order_fkey"
            columns: ["order_id", "business_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      order_status_events: {
        Row: {
          business_id: string
          changed_by: string | null
          created_at: string
          from_status: string | null
          id: string
          note: string
          order_id: string
          to_status: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          changed_by?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          note?: string
          order_id: string
          to_status: string
        }
        Update: {
          business_id?: string
          changed_by?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          note?: string
          order_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_events_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_status_events_order_fkey"
            columns: ["order_id", "business_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      orders: {
        Row: {
          accepted_at: string | null
          business_id: string
          cancelled_at: string | null
          cancelled_reason: string | null
          completed_at: string | null
          created_at: string
          customer_id: string
          customer_note: string
          discount_cents: number
          id: string
          inventory_deducted: boolean
          order_number: string
          payment_method: string
          payment_status: string
          preparing_at: string | null
          promotion_id: string | null
          ready_at: string | null
          status: string
          subtotal_cents: number
          total_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          business_id: string
          cancelled_at?: string | null
          cancelled_reason?: string | null
          completed_at?: string | null
          created_at?: string
          customer_id: string
          customer_note?: string
          discount_cents?: number
          id?: string
          inventory_deducted?: boolean
          order_number: string
          payment_method?: string
          payment_status?: string
          preparing_at?: string | null
          promotion_id?: string | null
          ready_at?: string | null
          status?: string
          subtotal_cents: number
          total_cents: number
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          business_id?: string
          cancelled_at?: string | null
          cancelled_reason?: string | null
          completed_at?: string | null
          created_at?: string
          customer_id?: string
          customer_note?: string
          discount_cents?: number
          id?: string
          inventory_deducted?: boolean
          order_number?: string
          payment_method?: string
          payment_status?: string
          preparing_at?: string | null
          promotion_id?: string | null
          ready_at?: string | null
          status?: string
          subtotal_cents?: number
          total_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_promotion_fkey"
            columns: ["promotion_id", "business_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      product_addon_links: {
        Row: {
          addon_id: string
          business_id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          addon_id: string
          business_id: string
          product_id: string
        }
        Update: {
          addon_id?: string
          business_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_addon_links_addon_fkey"
            columns: ["addon_id", "business_id"]
            isOneToOne: false
            referencedRelation: "product_addons"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "product_addon_links_product_fkey"
            columns: ["product_id", "business_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      product_addons: {
        Row: {
          business_id: string
          created_at: string
          id: string
          is_available: boolean
          name: string
          price_cents: number
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          is_available?: boolean
          name: string
          price_cents: number
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          is_available?: boolean
          name?: string
          price_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_addons_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          business_id: string | null
          created_at: string
          id: string
          is_system: boolean
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          business_id?: string | null
          created_at?: string
          id?: string
          is_system?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          business_id?: string | null
          created_at?: string
          id?: string
          is_system?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      product_customization_rules: {
        Row: {
          allow_ice_level: boolean
          allow_sugar_level: boolean
          business_id: string
          ice_levels: NonNullable<Json>
          product_id: string
          sugar_levels: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          allow_ice_level?: boolean
          allow_sugar_level?: boolean
          business_id: string
          ice_levels?: NonNullable<Json>
          product_id: string
          sugar_levels?: NonNullable<Json>
        }
        Update: {
          allow_ice_level?: boolean
          allow_sugar_level?: boolean
          business_id?: string
          ice_levels?: NonNullable<Json>
          product_id?: string
          sugar_levels?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "product_customization_rules_product_fkey"
            columns: ["product_id", "business_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      product_recipes: {
        Row: {
          business_id: string
          created_at: string
          id: string
          ingredient_id: string
          product_id: string
          quantity_required: number
          size_id: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          ingredient_id: string
          product_id: string
          quantity_required: number
          size_id?: string | null
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          ingredient_id?: string
          product_id?: string
          quantity_required?: number
          size_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_recipes_ingredient_fkey"
            columns: ["ingredient_id", "business_id"]
            isOneToOne: false
            referencedRelation: "ingredients"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "product_recipes_product_fkey"
            columns: ["product_id", "business_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id", "business_id"]
          },
          {
            foreignKeyName: "product_recipes_size_fkey"
            columns: ["size_id", "business_id"]
            isOneToOne: false
            referencedRelation: "product_sizes"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      product_sizes: {
        Row: {
          business_id: string
          created_at: string
          id: string
          is_available: boolean
          name: string
          price_delta_cents: number
          product_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          is_available?: boolean
          name: string
          price_delta_cents?: number
          product_id: string
          sort_order?: number
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          is_available?: boolean
          name?: string
          price_delta_cents?: number
          product_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_sizes_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_sizes_product_business_fkey"
            columns: ["product_id", "business_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      products: {
        Row: {
          allow_customization: boolean
          business_id: string
          category_id: string
          created_at: string
          id: string
          image_url: string | null
          is_archived: boolean
          is_available: boolean
          is_featured: boolean
          name: string
          price_cents: number
          requires_recipe_inventory: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_customization?: boolean
          business_id: string
          category_id: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_archived?: boolean
          is_available?: boolean
          is_featured?: boolean
          name: string
          price_cents: number
          requires_recipe_inventory?: boolean
          updated_at?: string
        }
        Update: {
          allow_customization?: boolean
          business_id?: string
          category_id?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_archived?: boolean
          is_available?: boolean
          is_featured?: boolean
          name?: string
          price_cents?: number
          requires_recipe_inventory?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_borders: {
        Row: {
          created_at: string
          css_config: NonNullable<Json>
          description: string
          id: string
          image_url: string | null
          is_active: boolean
          is_default: boolean
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          css_config?: NonNullable<Json>
          description?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_default?: boolean
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          css_config?: NonNullable<Json>
          description?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_default?: boolean
          name?: string
          slug?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          equipped_border_id: string | null
          full_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          equipped_border_id?: string | null
          full_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          equipped_border_id?: string | null
          full_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_equipped_border_id_fkey"
            columns: ["equipped_border_id"]
            isOneToOne: false
            referencedRelation: "profile_borders"
            referencedColumns: ["id"]
          },
        ]
      }
      promotions: {
        Row: {
          business_id: string
          code: string | null
          created_at: string
          description: string
          discount_type: string
          discount_value: number
          ends_at: string | null
          id: string
          is_active: boolean
          min_order_cents: number
          starts_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          code?: string | null
          created_at?: string
          description?: string
          discount_type: string
          discount_value: number
          ends_at?: string | null
          id?: string
          is_active?: boolean
          min_order_cents?: number
          starts_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          code?: string | null
          created_at?: string
          description?: string
          discount_type?: string
          discount_value?: number
          ends_at?: string | null
          id?: string
          is_active?: boolean
          min_order_cents?: number
          starts_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_grants: {
        Row: {
          border_id: string
          event_id: string
          granted_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          border_id: string
          event_id: string
          granted_at?: string
          id?: string
          user_id: string
        }
        Update: {
          border_id?: string
          event_id?: string
          granted_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_grants_border_id_fkey"
            columns: ["border_id"]
            isOneToOne: false
            referencedRelation: "profile_borders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_grants_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_grants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_invitations: {
        Row: {
          business_id: string
          created_at: string
          created_by: string
          email: string | null
          expires_at: string
          id: string
          permissions: NonNullable<Json>
          revoked_at: string | null
          role: string
          token_hash: string
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          created_by: string
          email?: string | null
          expires_at: string
          id?: string
          permissions?: NonNullable<Json>
          revoked_at?: string | null
          role: string
          token_hash: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string
          email?: string | null
          expires_at?: string
          id?: string
          permissions?: NonNullable<Json>
          revoked_at?: string | null
          role?: string
          token_hash?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_invitations_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_invitations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_invitations_used_by_fkey"
            columns: ["used_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_borders: {
        Row: {
          acquired_at: string
          border_id: string
          id: string
          source_event_id: string | null
          source_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          border_id: string
          id?: string
          source_event_id?: string | null
          source_type: string
          user_id: string
        }
        Update: {
          acquired_at?: string
          border_id?: string
          id?: string
          source_event_id?: string | null
          source_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_borders_border_id_fkey"
            columns: ["border_id"]
            isOneToOne: false
            referencedRelation: "profile_borders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_borders_source_event_fkey"
            columns: ["source_event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_borders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_staff_invitation: { Args: { p_token: string }; Returns: string }
      adjust_ingredient_stock: {
        Args: {
          p_delta: number
          p_ingredient_id: string
          p_note?: string
          p_reason: string
        }
        Returns: number
      }
      confirm_cash_payment_and_complete: {
        Args: { p_note?: string; p_order_id: string }
        Returns: undefined
      }
      create_business_event: {
        Args: {
          p_border_description?: string
          p_border_name?: string
          p_border_variant?: string
          p_business_id: string
          p_description: string
          p_ends_at: string
          p_image_url: string
          p_name: string
          p_requirement_type: string
          p_requirement_value: number
          p_starts_at: string
        }
        Returns: string
      }
      create_pickup_order: {
        Args: {
          p_business_id: string
          p_customer_note?: string
          p_promotion_code?: string
        }
        Returns: {
          order_id: string
          order_number: string
        }[]
      }
      ensure_starter_border: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      equip_profile_border: {
        Args: { p_border_id: string }
        Returns: undefined
      }
      respond_ownership_transfer: {
        Args: { p_accept: boolean; p_token: string }
        Returns: string
      }
      transition_order_status: {
        Args: { p_next_status: string; p_note?: string; p_order_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
