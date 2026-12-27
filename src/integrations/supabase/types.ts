export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      addresses: {
        Row: {
          city: string;
          country: string;
          created_at: string;
          email: string | null;
          full_name: string;
          id: string;
          is_default: boolean;
          phone: string | null;
          postal_code: string | null;
          state: string;
          street: string;
          user_id: string;
        };
        Insert: {
          city: string;
          country: string;
          created_at?: string;
          email?: string | null;
          full_name: string;
          id?: string;
          is_default?: boolean;
          phone?: string | null;
          postal_code?: string | null;
          state: string;
          street: string;
          user_id: string;
        };
        Update: {
          city?: string;
          country?: string;
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id?: string;
          is_default?: boolean;
          phone?: string | null;
          postal_code?: string | null;
          state?: string;
          street?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      brands: {
        Row: {
          cover_url: string | null;
          created_at: string;
          description: string | null;
          id: string;
          instagram_url: string | null;
          is_suspended: boolean;
          logo_url: string | null;
          name: string;
          owner_id: string | null;
          return_policy: string | null;
          shipping_policy: string | null;
          size_chart_url: string | null;
          slug: string;
          updated_at: string;
          verified: boolean;
          website_url: string | null;
        };
        Insert: {
          cover_url?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          instagram_url?: string | null;
          is_suspended?: boolean;
          logo_url?: string | null;
          name: string;
          owner_id?: string | null;
          return_policy?: string | null;
          shipping_policy?: string | null;
          size_chart_url?: string | null;
          slug: string;
          updated_at?: string;
          verified?: boolean;
          website_url?: string | null;
        };
        Update: {
          cover_url?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          instagram_url?: string | null;
          is_suspended?: boolean;
          logo_url?: string | null;
          name?: string;
          owner_id?: string | null;
          return_policy?: string | null;
          shipping_policy?: string | null;
          size_chart_url?: string | null;
          slug?: string;
          updated_at?: string;
          verified?: boolean;
          website_url?: string | null;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          sort_order: number;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          availability: Database["public"]["Enums"]["availability_type"];
          balance_cents: number;
          balance_paid_at: string | null;
          brand_id: string;
          brand_name: string;
          created_at: string;
          delivered_at: string | null;
          delivery_code: string | null;
          delivery_status: Database["public"]["Enums"]["item_delivery_status"];
          deposit_cents: number;
          deposit_paid_at: string | null;
          id: string;
          lead_time_days: number;
          order_id: string;
          product_id: string | null;
          product_image: string | null;
          product_name: string;
          qty: number;
          rider_id: string | null;
          size: string | null;
          unit_price_cents: number;
        };
        Insert: {
          availability: Database["public"]["Enums"]["availability_type"];
          balance_cents?: number;
          balance_paid_at?: string | null;
          brand_id: string;
          brand_name: string;
          created_at?: string;
          delivered_at?: string | null;
          delivery_code?: string | null;
          delivery_status?: Database["public"]["Enums"]["item_delivery_status"];
          deposit_cents?: number;
          deposit_paid_at?: string | null;
          id?: string;
          lead_time_days?: number;
          order_id: string;
          product_id?: string | null;
          product_image?: string | null;
          product_name: string;
          qty: number;
          rider_id?: string | null;
          size?: string | null;
          unit_price_cents: number;
        };
        Update: {
          availability?: Database["public"]["Enums"]["availability_type"];
          balance_cents?: number;
          balance_paid_at?: string | null;
          brand_id?: string;
          brand_name?: string;
          created_at?: string;
          delivered_at?: string | null;
          delivery_code?: string | null;
          delivery_status?: Database["public"]["Enums"]["item_delivery_status"];
          deposit_cents?: number;
          deposit_paid_at?: string | null;
          id?: string;
          lead_time_days?: number;
          order_id?: string;
          product_id?: string | null;
          product_image?: string | null;
          product_name?: string;
          qty?: number;
          rider_id?: string | null;
          size?: string | null;
          unit_price_cents?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_brand_id_fkey";
            columns: ["brand_id"];
            isOneToOne: false;
            referencedRelation: "brands";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          created_at: string;
          currency: string;
          id: string;
          order_number: string;
          payment_status: string;
          paystack_reference: string | null;
          shipping_address: Json;
          shipping_cents: number;
          status: Database["public"]["Enums"]["order_status"];
          subtotal_cents: number;
          tax_cents: number;
          total_cents: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          currency?: string;
          id?: string;
          order_number: string;
          payment_status?: string;
          paystack_reference?: string | null;
          shipping_address: Json;
          shipping_cents?: number;
          status?: Database["public"]["Enums"]["order_status"];
          subtotal_cents: number;
          tax_cents?: number;
          total_cents: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          currency?: string;
          id?: string;
          order_number?: string;
          payment_status?: string;
          paystack_reference?: string | null;
          shipping_address?: Json;
          shipping_cents?: number;
          status?: Database["public"]["Enums"]["order_status"];
          subtotal_cents?: number;
          tax_cents?: number;
          total_cents?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      payout_accounts: {
        Row: {
          account_name: string;
          account_number: string;
          bank_name: string;
          brand_id: string;
          created_at: string;
          id: string;
          paystack_recipient_code: string | null;
          updated_at: string;
        };
        Insert: {
          account_name: string;
          account_number: string;
          bank_name: string;
          brand_id: string;
          created_at?: string;
          id?: string;
          paystack_recipient_code?: string | null;
          updated_at?: string;
        };
        Update: {
          account_name?: string;
          account_number?: string;
          bank_name?: string;
          brand_id?: string;
          created_at?: string;
          id?: string;
          paystack_recipient_code?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      payouts: {
        Row: {
          amount_cents: number;
          brand_id: string;
          created_at: string;
          currency: string;
          id: string;
          notes: string | null;
          paid_at: string | null;
          reference: string | null;
          requested_at: string;
          requested_by: string;
          status: Database["public"]["Enums"]["payout_status"];
          updated_at: string;
        };
        Insert: {
          amount_cents: number;
          brand_id: string;
          created_at?: string;
          currency?: string;
          id?: string;
          notes?: string | null;
          paid_at?: string | null;
          reference?: string | null;
          requested_at?: string;
          requested_by: string;
          status?: Database["public"]["Enums"]["payout_status"];
          updated_at?: string;
        };
        Update: {
          amount_cents?: number;
          brand_id?: string;
          created_at?: string;
          currency?: string;
          id?: string;
          notes?: string | null;
          paid_at?: string | null;
          reference?: string | null;
          requested_at?: string;
          requested_by?: string;
          status?: Database["public"]["Enums"]["payout_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          availability: Database["public"]["Enums"]["availability_type"];
          brand_id: string;
          category_id: string | null;
          created_at: string;
          currency: string;
          deposit_percent: number;
          description: string | null;
          house_category: string | null;
          id: string;
          images: string[];
          is_house_label: boolean;
          is_published: boolean;
          lead_time_days: number;
          name: string;
          price_cents: number;
          size_chart_url: string | null;
          sizes: string[];
          slug: string;
          stock: number | null;
          updated_at: string;
        };
        Insert: {
          availability?: Database["public"]["Enums"]["availability_type"];
          brand_id: string;
          category_id?: string | null;
          created_at?: string;
          currency?: string;
          deposit_percent?: number;
          description?: string | null;
          house_category?: string | null;
          id?: string;
          images?: string[];
          is_house_label?: boolean;
          is_published?: boolean;
          lead_time_days?: number;
          name: string;
          price_cents: number;
          size_chart_url?: string | null;
          sizes?: string[];
          slug: string;
          stock?: number | null;
          updated_at?: string;
        };
        Update: {
          availability?: Database["public"]["Enums"]["availability_type"];
          brand_id?: string;
          category_id?: string | null;
          created_at?: string;
          currency?: string;
          deposit_percent?: number;
          description?: string | null;
          house_category?: string | null;
          id?: string;
          images?: string[];
          is_house_label?: boolean;
          is_published?: boolean;
          lead_time_days?: number;
          name?: string;
          price_cents?: number;
          size_chart_url?: string | null;
          sizes?: string[];
          slug?: string;
          stock?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey";
            columns: ["brand_id"];
            isOneToOne: false;
            referencedRelation: "brands";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string | null;
          full_name: string | null;
          id: string;
          phone: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id: string;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id?: string;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          brand_id: string | null;
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          brand_id?: string | null;
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          brand_id?: string | null;
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_escrow_summary: { Args: never; Returns: Json };
      admin_grant_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      admin_list_brands: {
        Args: never;
        Returns: {
          created_at: string;
          id: string;
          is_suspended: boolean;
          logo_url: string;
          name: string;
          owner_email: string;
          owner_id: string;
          product_count: number;
          slug: string;
          verified: boolean;
        }[];
      };
      admin_list_payouts: {
        Args: never;
        Returns: {
          amount_cents: number;
          brand_id: string;
          brand_name: string;
          currency: string;
          id: string;
          notes: string;
          paid_at: string;
          reference: string;
          requested_at: string;
          status: string;
        }[];
      };
      admin_list_users: {
        Args: never;
        Returns: {
          created_at: string;
          email: string;
          full_name: string;
          roles: string[];
          user_id: string;
        }[];
      };
      admin_revoke_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      admin_set_brand_flags: {
        Args: { _brand_id: string; _is_suspended: boolean; _verified: boolean };
        Returns: boolean;
      };
      admin_set_payout_status: {
        Args: { _notes: string; _payout_id: string; _status: string };
        Returns: boolean;
      };
      admin_stats: { Args: never; Returns: Json };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      owns_brand: {
        Args: { _brand_id: string; _user_id: string };
        Returns: boolean;
      };
    };
    Enums: {
      app_role: "consumer" | "brand_owner" | "rider" | "admin";
      availability_type: "ready_to_ship" | "made_to_order";
      item_delivery_status: "awaiting_balance" | "balance_paid" | "with_rider" | "delivered";
      order_status:
        | "pending_deposit"
        | "deposit_paid"
        | "in_production"
        | "ready_for_dispatch"
        | "out_for_delivery"
        | "delivered"
        | "cancelled";
      payout_status: "requested" | "approved" | "paid" | "rejected" | "frozen";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["consumer", "brand_owner", "rider", "admin"],
      availability_type: ["ready_to_ship", "made_to_order"],
      item_delivery_status: ["awaiting_balance", "balance_paid", "with_rider", "delivered"],
      order_status: [
        "pending_deposit",
        "deposit_paid",
        "in_production",
        "ready_for_dispatch",
        "out_for_delivery",
        "delivered",
        "cancelled",
      ],
      payout_status: ["requested", "approved", "paid", "rejected", "frozen"],
    },
  },
} as const;
