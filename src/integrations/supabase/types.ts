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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      admin_corrections: {
        Row: {
          admin_id: string
          correction_type: string
          created_at: string
          id: string
          internal_comment: string | null
          new_values: Json | null
          order_id: string
          previous_values: Json | null
          reason: string
        }
        Insert: {
          admin_id: string
          correction_type: string
          created_at?: string
          id?: string
          internal_comment?: string | null
          new_values?: Json | null
          order_id: string
          previous_values?: Json | null
          reason: string
        }
        Update: {
          admin_id?: string
          correction_type?: string
          created_at?: string
          id?: string
          internal_comment?: string | null
          new_values?: Json | null
          order_id?: string
          previous_values?: Json | null
          reason?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          response: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          response?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          response?: string | null
          user_id?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string | null
          participant_1_id: string
          participant_1_last_seen: string | null
          participant_2_id: string
          participant_2_last_seen: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          participant_1_id: string
          participant_1_last_seen?: string | null
          participant_2_id: string
          participant_2_last_seen?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          participant_1_id?: string
          participant_1_last_seen?: string | null
          participant_2_id?: string
          participant_2_last_seen?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      inquiries: {
        Row: {
          created_at: string
          from_user_id: string
          id: string
          listing_id: string
          message: string
          quantity: number
          response: string | null
          status: string
          to_organization_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          from_user_id: string
          id?: string
          listing_id: string
          message: string
          quantity: number
          response?: string | null
          status?: string
          to_organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          from_user_id?: string
          id?: string
          listing_id?: string
          message?: string
          quantity?: number
          response?: string | null
          status?: string
          to_organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inquiries_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inquiries_to_organization_id_fkey"
            columns: ["to_organization_id"]
            isOneToOne: false
            referencedRelation: "organization_ratings"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "inquiries_to_organization_id_fkey"
            columns: ["to_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          availability: boolean
          created_at: string
          created_by: string
          description: string
          id: string
          images: string[] | null
          organization_id: string
          price: number
          product_type: string
          quantity: number
          sale_date: string | null
          stock_available: number | null
          stock_initial: number | null
          title: string
          unit: string
          updated_at: string
        }
        Insert: {
          availability?: boolean
          created_at?: string
          created_by: string
          description: string
          id?: string
          images?: string[] | null
          organization_id: string
          price: number
          product_type: string
          quantity: number
          sale_date?: string | null
          stock_available?: number | null
          stock_initial?: number | null
          title: string
          unit: string
          updated_at?: string
        }
        Update: {
          availability?: boolean
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          images?: string[] | null
          organization_id?: string
          price?: number
          product_type?: string
          quantity?: number
          sale_date?: string | null
          stock_available?: number | null
          stock_initial?: number | null
          title?: string
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_ratings"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "listings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          message_type: string
          metadata: Json | null
          read: boolean
          sender_id: string
          updated_at: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          message_type?: string
          metadata?: Json | null
          read?: boolean
          sender_id: string
          updated_at?: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          message_type?: string
          metadata?: Json | null
          read?: boolean
          sender_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          read: boolean
          related_listing_id: string | null
          related_order_id: string | null
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          read?: boolean
          related_listing_id?: string | null
          related_order_id?: string | null
          title: string
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          read?: boolean
          related_listing_id?: string | null
          related_order_id?: string | null
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          buyer_id: string
          created_at: string
          delivered_at: string | null
          delivery_address: string | null
          id: string
          inquiry_id: string | null
          listing_id: string | null
          notes: string | null
          quantity: number | null
          received_at: string | null
          seller_organization_id: string
          status: Database["public"]["Enums"]["order_status_enum"]
          total_amount: number
          unit_price: number | null
          updated_at: string
        }
        Insert: {
          buyer_id: string
          created_at?: string
          delivered_at?: string | null
          delivery_address?: string | null
          id?: string
          inquiry_id?: string | null
          listing_id?: string | null
          notes?: string | null
          quantity?: number | null
          received_at?: string | null
          seller_organization_id: string
          status?: Database["public"]["Enums"]["order_status_enum"]
          total_amount: number
          unit_price?: number | null
          updated_at?: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          delivered_at?: string | null
          delivery_address?: string | null
          id?: string
          inquiry_id?: string | null
          listing_id?: string | null
          notes?: string | null
          quantity?: number | null
          received_at?: string | null
          seller_organization_id?: string
          status?: Database["public"]["Enums"]["order_status_enum"]
          total_amount?: number
          unit_price?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_inquiry_id_fkey"
            columns: ["inquiry_id"]
            isOneToOne: false
            referencedRelation: "inquiries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_seller_organization_id_fkey"
            columns: ["seller_organization_id"]
            isOneToOne: false
            referencedRelation: "organization_ratings"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "orders_seller_organization_id_fkey"
            columns: ["seller_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["membership_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          role?: Database["public"]["Enums"]["membership_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["membership_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_ratings"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_transactions: {
        Row: {
          amount: number
          created_at: string
          currency: string
          description: string | null
          id: string
          metadata: Json | null
          organization_id: string | null
          paid_at: string | null
          payment_method: string | null
          paystack_reference: string | null
          reference: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          organization_id?: string | null
          paid_at?: string | null
          payment_method?: string | null
          paystack_reference?: string | null
          reference: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          organization_id?: string | null
          paid_at?: string | null
          payment_method?: string | null
          paystack_reference?: string | null
          reference?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      paystack_webhooks: {
        Row: {
          created_at: string
          data: Json
          error_message: string | null
          event_type: string
          id: string
          paystack_reference: string | null
          processed: boolean | null
        }
        Insert: {
          created_at?: string
          data: Json
          error_message?: string | null
          event_type: string
          id?: string
          paystack_reference?: string | null
          processed?: boolean | null
        }
        Update: {
          created_at?: string
          data?: Json
          error_message?: string | null
          event_type?: string
          id?: string
          paystack_reference?: string | null
          processed?: boolean | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          city: string
          created_at: string
          full_name: string
          id: string
          updated_at: string
          user_id: string
          username: string
        }
        Insert: {
          avatar_url?: string | null
          city: string
          created_at?: string
          full_name: string
          id?: string
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          city?: string
          created_at?: string
          full_name?: string
          id?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      review_helpful_votes: {
        Row: {
          created_at: string | null
          id: string
          is_helpful: boolean
          review_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_helpful: boolean
          review_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_helpful?: boolean
          review_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_helpful_votes_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      review_reminders: {
        Row: {
          buyer_id: string
          created_at: string
          id: string
          order_id: string
          organization_id: string
          reminder_type: string
          sent_at: string
        }
        Insert: {
          buyer_id: string
          created_at?: string
          id?: string
          order_id: string
          organization_id: string
          reminder_type?: string
          sent_at?: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          id?: string
          order_id?: string
          organization_id?: string
          reminder_type?: string
          sent_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string | null
          communication_rating: number | null
          created_at: string | null
          delivery_rating: number | null
          helpful_count: number | null
          id: string
          is_published: boolean | null
          is_verified: boolean | null
          order_id: string | null
          organization_id: string
          quality_rating: number | null
          rating: number
          reviewer_id: string
          title: string | null
          updated_at: string | null
        }
        Insert: {
          comment?: string | null
          communication_rating?: number | null
          created_at?: string | null
          delivery_rating?: number | null
          helpful_count?: number | null
          id?: string
          is_published?: boolean | null
          is_verified?: boolean | null
          order_id?: string | null
          organization_id: string
          quality_rating?: number | null
          rating: number
          reviewer_id: string
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          comment?: string | null
          communication_rating?: number | null
          created_at?: string | null
          delivery_rating?: number | null
          helpful_count?: number | null
          id?: string
          is_published?: boolean | null
          is_verified?: boolean | null
          order_id?: string | null
          organization_id?: string
          quality_rating?: number | null
          rating?: number
          reviewer_id?: string
          title?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders_detailed"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_ratings"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "reviews_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          active: boolean | null
          created_at: string
          currency: string
          description: string | null
          features: Json | null
          id: string
          interval_type: string
          max_listings: number | null
          max_orders: number | null
          name: string
          paystack_plan_code: string | null
          price: number
          priority_support: boolean | null
          updated_at: string
        }
        Insert: {
          active?: boolean | null
          created_at?: string
          currency?: string
          description?: string | null
          features?: Json | null
          id?: string
          interval_type?: string
          max_listings?: number | null
          max_orders?: number | null
          name: string
          paystack_plan_code?: string | null
          price: number
          priority_support?: boolean | null
          updated_at?: string
        }
        Update: {
          active?: boolean | null
          created_at?: string
          currency?: string
          description?: string | null
          features?: Json | null
          id?: string
          interval_type?: string
          max_listings?: number | null
          max_orders?: number | null
          name?: string
          paystack_plan_code?: string | null
          price?: number
          priority_support?: boolean | null
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          amount: number | null
          created_at: string
          currency: string | null
          current_period_end: string | null
          current_period_start: string | null
          id: string
          last_payment_date: string | null
          next_payment_date: string | null
          organization_id: string | null
          payment_method: string | null
          paystack_authorization_code: string | null
          paystack_customer_code: string | null
          paystack_plan_code: string | null
          paystack_subscription_id: string | null
          plan: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number | null
          created_at?: string
          currency?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          last_payment_date?: string | null
          next_payment_date?: string | null
          organization_id?: string | null
          payment_method?: string | null
          paystack_authorization_code?: string | null
          paystack_customer_code?: string | null
          paystack_plan_code?: string | null
          paystack_subscription_id?: string | null
          plan: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number | null
          created_at?: string
          currency?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          last_payment_date?: string | null
          next_payment_date?: string | null
          organization_id?: string | null
          payment_method?: string | null
          paystack_authorization_code?: string | null
          paystack_customer_code?: string | null
          paystack_plan_code?: string | null
          paystack_subscription_id?: string | null
          plan?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_ratings"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      orders_detailed: {
        Row: {
          buyer_id: string | null
          buyer_name: string | null
          buyer_username: string | null
          completion_hours: number | null
          created_at: string | null
          delivered_at: string | null
          delivery_address: string | null
          id: string | null
          inquiry_id: string | null
          listing_id: string | null
          notes: string | null
          product_description: string | null
          product_title: string | null
          product_type: string | null
          received_at: string | null
          seller_name: string | null
          seller_organization_id: string | null
          seller_slug: string | null
          status: Database["public"]["Enums"]["order_status_enum"] | null
          status_label: string | null
          total_amount: number | null
          unit_price: number | null
          updated_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_inquiry_id_fkey"
            columns: ["inquiry_id"]
            isOneToOne: false
            referencedRelation: "inquiries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_seller_organization_id_fkey"
            columns: ["seller_organization_id"]
            isOneToOne: false
            referencedRelation: "organization_ratings"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "orders_seller_organization_id_fkey"
            columns: ["seller_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_ratings: {
        Row: {
          average_communication: number | null
          average_delivery: number | null
          average_quality: number | null
          average_rating: number | null
          first_review_date: string | null
          five_stars: number | null
          four_stars: number | null
          latest_review_date: string | null
          one_star: number | null
          organization_id: string | null
          organization_name: string | null
          organization_slug: string | null
          three_stars: number | null
          total_reviews: number | null
          two_stars: number | null
          verified_reviews: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_correct_order: {
        Args: {
          p_correction_type: string
          p_internal_comment?: string
          p_new_status?: Database["public"]["Enums"]["order_status_enum"]
          p_order_id: string
          p_reason: string
          p_stock_adjustment?: number
        }
        Returns: Json
      }
      admin_list_users: {
        Args: { limit_count?: number }
        Returns: {
          created_at: string
          full_name: string
          roles: Database["public"]["Enums"]["app_role"][]
          user_id: string
          username: string
        }[]
      }
      create_organization_with_member: {
        Args: { org_description?: string; org_name: string; org_slug: string }
        Returns: Json
      }
      create_review: {
        Args: {
          p_comment?: string
          p_communication_rating?: number
          p_delivery_rating?: number
          p_order_id?: string
          p_organization_id: string
          p_quality_rating?: number
          p_rating: number
          p_title?: string
        }
        Returns: Json
      }
      current_user_has_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: boolean
      }
      has_org_role: {
        Args: {
          org_id: string
          roles: Database["public"]["Enums"]["membership_role"][]
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_org_member: {
        Args: { org_id: string }
        Returns: boolean
      }
      promote_to_admin: {
        Args: { user_email: string }
        Returns: Json
      }
      promote_to_breeder: {
        Args: { user_email: string }
        Returns: Json
      }
      update_order_status: {
        Args:
          | {
              new_status: Database["public"]["Enums"]["order_status"]
              order_id: string
            }
          | {
              new_status: Database["public"]["Enums"]["order_status_enum"]
              order_id: string
            }
        Returns: Json
      }
      vote_review_helpful: {
        Args: { p_is_helpful: boolean; p_review_id: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "eleveur" | "acheteur" | "admin"
      membership_role: "owner" | "admin" | "member" | "viewer"
      order_status:
        | "pending"
        | "accepted"
        | "delivered"
        | "received"
        | "cancelled"
      order_status_enum:
        | "pending"
        | "accepted"
        | "delivered"
        | "received"
        | "cancelled"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["eleveur", "acheteur", "admin"],
      membership_role: ["owner", "admin", "member", "viewer"],
      order_status: [
        "pending",
        "accepted",
        "delivered",
        "received",
        "cancelled",
      ],
      order_status_enum: [
        "pending",
        "accepted",
        "delivered",
        "received",
        "cancelled",
      ],
    },
  },
} as const
