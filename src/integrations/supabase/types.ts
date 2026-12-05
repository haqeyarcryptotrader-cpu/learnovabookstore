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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      book_access: {
        Row: {
          book_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          book_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      book_reviews: {
        Row: {
          author_name: string
          book_id: string
          content: string
          created_at: string
          id: string
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          book_id: string
          content?: string
          created_at?: string
          id?: string
          rating: number
          user_id: string
        }
        Update: {
          author_name?: string
          book_id?: string
          content?: string
          created_at?: string
          id?: string
          rating?: number
          user_id?: string
        }
        Relationships: []
      }
      books: {
        Row: {
          author: string
          category: string
          cover_url: string
          created_at: string
          description: string
          hard_price: number | null
          id: string
          in_stock: boolean
          pdf_link: string
          sample_pages: string | null
          soft_price: number | null
          title: string
        }
        ComputedFields: never
        Insert: {
          author?: string
          category?: string
          cover_url?: string
          created_at?: string
          description?: string
          hard_price?: number | null
          id: string
          in_stock?: boolean
          pdf_link?: string
          sample_pages?: string | null
          soft_price?: number | null
          title: string
        }
        Update: {
          author?: string
          category?: string
          cover_url?: string
          created_at?: string
          description?: string
          hard_price?: number | null
          id?: string
          in_stock?: boolean
          pdf_link?: string
          sample_pages?: string | null
          soft_price?: number | null
          title?: string
        }
        Relationships: []
      }
      community_posts: {
        Row: {
          author_name: string
          content: string
          created_at: string
          id: string
          image_url: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          image_url?: string
          status?: string
          user_id: string
        }
        Update: {
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          image_url?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          address: string
          city: string
          created_at: string
          customer_name: string
          id: string
          items: NonNullable<Json>
          payment_method: string
          phone: string
          referral_code: string | null
          referrer_id: string | null
          status: string
          total_afn: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string
          city?: string
          created_at?: string
          customer_name: string
          id?: string
          items?: NonNullable<Json>
          payment_method?: string
          phone: string
          referral_code?: string | null
          referrer_id?: string | null
          status?: string
          total_afn?: number
          user_id?: string | null
        }
        Update: {
          address?: string
          city?: string
          created_at?: string
          customer_name?: string
          id?: string
          items?: NonNullable<Json>
          payment_method?: string
          phone?: string
          referral_code?: string | null
          referrer_id?: string | null
          status?: string
          total_afn?: number
          user_id?: string | null
        }
        Relationships: []
      }
      page_views: {
        Row: {
          country: string | null
          created_at: string | null
          device: string | null
          id: string
          path: string | null
          session_id: string | null
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string | null
          device?: string | null
          id?: string
          path?: string | null
          session_id?: string | null
        }
        Update: {
          country?: string | null
          created_at?: string | null
          device?: string | null
          id?: string
          path?: string | null
          session_id?: string | null
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          author_name: string
          content: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          content: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string
          city: string
          created_at: string
          full_name: string
          id: string
          phone: string
          referral_code: string | null
          referred_by: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string
          city?: string
          created_at?: string
          full_name?: string
          id: string
          phone?: string
          referral_code?: string | null
          referred_by?: string | null
        }
        Update: {
          address?: string
          city?: string
          created_at?: string
          full_name?: string
          id?: string
          phone?: string
          referral_code?: string | null
          referred_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_clicks: {
        Row: {
          book_id: string | null
          created_at: string
          id: string
          referrer_id: string
        }
        ComputedFields: never
        Insert: {
          book_id?: string | null
          created_at?: string
          id?: string
          referrer_id: string
        }
        Update: {
          book_id?: string | null
          created_at?: string
          id?: string
          referrer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_clicks_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_commissions: {
        Row: {
          amount_afn: number
          approve_after: string
          created_at: string
          id: string
          order_id: string
          referrer_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_afn: number
          approve_after?: string
          created_at?: string
          id?: string
          order_id: string
          referrer_id: string
          status?: string
        }
        Update: {
          amount_afn?: number
          approve_after?: string
          created_at?: string
          id?: string
          order_id?: string
          referrer_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_commissions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_payouts: {
        Row: {
          account: string
          amount_afn: number
          created_at: string
          id: string
          method: string
          paid_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account?: string
          amount_afn: number
          created_at?: string
          id?: string
          method: string
          paid_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          account?: string
          amount_afn?: number
          created_at?: string
          id?: string
          method?: string
          paid_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_grant_book: {
        Args: { _book_id: string; _email: string }
        Returns: undefined
      }
      admin_list_commissions: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount_afn: number
          created_at: string
          id: string
          matured: boolean
          order_id: string
          referrer_name: string
          referrer_phone: string
          status: string
        }[]
      }
      admin_list_payouts: {
        Args: Record<PropertyKey, never>
        Returns: {
          account: string
          amount_afn: number
          created_at: string
          email: string
          full_name: string
          id: string
          method: string
          phone: string
          status: string
          user_id: string
        }[]
      }
      admin_list_referrers: {
        Args: Record<PropertyKey, never>
        Returns: {
          clicks: number
          customers: number
          full_name: string
          orders: number
          pending_commission_afn: number
          phone: string
          user_id: string
        }[]
      }
      admin_set_payout_status: {
        Args: { _id: string; _status: string }
        Returns: undefined
      }
      book_pdf_links: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          pdf_link: string
        }[]
      }
      calculate_referral_commission: { Args: { items: Json }; Returns: number }
      claim_stored_referral: { Args: { _code: string }; Returns: undefined }
      gen_referral_code: { Args: Record<PropertyKey, never>; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_referral_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          clicks: number
          customers: number
        }[]
      }
      my_referral_payouts: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount_afn: number
          created_at: string
          id: string
          method: string
          status: string
        }[]
      }
      my_referral_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          available_afn: number
          code: string
          paid_afn: number
          pending_afn: number
          referred_orders: number
        }[]
      }
      reader_pdf_link: { Args: { _book_id: string }; Returns: string }
      record_referral_click: {
        Args: { _book_id?: string; _code: string }
        Returns: undefined
      }
      request_referral_payout: {
        Args: { _account: string; _amount: number; _method: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin"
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
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
