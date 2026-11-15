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
      campus_poll_votes: {
        Row: {
          option_index: number
          poll_date: string
          user_id: string
        }
        Insert: {
          option_index: number
          poll_date?: string
          user_id: string
        }
        Update: {
          option_index?: number
          poll_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campus_poll_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          parent_id: string | null
          post_id: string
        }
        Insert: {
          author_id?: string
          body: string
          created_at?: string
          id?: string
          parent_id?: string | null
          post_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          created_at: string
          id: string
          message_id: string | null
          post_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message_id?: string | null
          post_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string | null
          post_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "night_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      crush_matches: {
        Row: {
          created_at: string
          id: string
          user_a: string
          user_b: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          id?: string
          user_a?: string
          user_b?: string
        }
        Relationships: []
      }
      crushes: {
        Row: {
          created_at: string
          id: string
          label: string
          target_hash: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          label: string
          target_hash: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          target_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      email_otps: {
        Row: {
          attempts: number
          consumed_at: string | null
          email: string
          expires_at: string
          otp_hash: string
          purpose: string
        }
        Insert: {
          attempts?: number
          consumed_at?: string | null
          email: string
          expires_at: string
          otp_hash: string
          purpose: string
        }
        Update: {
          attempts?: number
          consumed_at?: string | null
          email?: string
          expires_at?: string
          otp_hash?: string
          purpose?: string
        }
        Relationships: []
      }
      hostel_points: {
        Row: {
          created_at: string
          hostel: string
          id: number
          points: number
          reason: string
        }
        Insert: {
          created_at?: string
          hostel: string
          id?: number
          points: number
          reason: string
        }
        Update: {
          created_at?: string
          hostel?: string
          id?: number
          points?: number
          reason?: string
        }
        Relationships: []
      }
      mess_ratings: {
        Row: {
          created_at: string
          day: string
          hostel: string
          id: string
          meal: string
          stars: number
          tag: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          day?: string
          hostel: string
          id?: string
          meal: string
          stars: number
          tag?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          day?: string
          hostel?: string
          id?: string
          meal?: string
          stars?: number
          tag?: string | null
          user_id?: string
        }
        Relationships: []
      }
      night_messages: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          report_count: number
        }
        Insert: {
          author_id?: string
          body: string
          created_at?: string
          id?: string
          report_count?: number
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          report_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "night_messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_votes: {
        Row: {
          option_idx: number
          post_id: string
          user_id: string
        }
        Insert: {
          option_idx: number
          post_id: string
          user_id?: string
        }
        Update: {
          option_idx?: number
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_votes: {
        Row: {
          post_id: string
          user_id: string
          value: number
        }
        Insert: {
          post_id: string
          user_id?: string
          value: number
        }
        Update: {
          post_id?: string
          user_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "post_votes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string
          body: string
          category: string
          comment_count: number
          created_at: string
          hostel: string
          id: string
          poll_options: Json | null
          report_count: number
          score: number
        }
        Insert: {
          author_id?: string
          body: string
          category: string
          comment_count?: number
          created_at?: string
          hostel: string
          id?: string
          poll_options?: Json | null
          report_count?: number
          score?: number
        }
        Update: {
          author_id?: string
          body?: string
          category?: string
          comment_count?: number
          created_at?: string
          hostel?: string
          id?: string
          poll_options?: Json | null
          report_count?: number
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          handle: string
          hostel: string | null
          id: string
        }
        Insert: {
          created_at?: string
          handle: string
          hostel?: string | null
          id: string
        }
        Update: {
          created_at?: string
          handle?: string
          hostel?: string | null
          id?: string
        }
        Relationships: []
      }
      user_identifiers: {
        Row: {
          id_hash: string
          kind: string
          user_id: string
        }
        Insert: {
          id_hash: string
          kind: string
          user_id: string
        }
        Update: {
          id_hash?: string
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_crush: { Args: { _target: string }; Returns: number }
      check_crush_matches: { Args: { _uid: string }; Returns: number }
      consume_email_otp: {
        Args: { _email: string; _hash: string; _purpose: string }
        Returns: boolean
      }
      crush_activity_today: { Args: never; Returns: number }
      daily_poll_pulse: { Args: never; Returns: Json }
      get_hostel_leaderboard: {
        Args: never
        Returns: {
          hostel: string
          points: number
          posts: number
        }[]
      }
      get_mess_pulse: {
        Args: { _hostel: string }
        Returns: {
          avg_stars: number
          meal: string
          top_tag: string
          votes: number
        }[]
      }
      has_instagram: { Args: never; Returns: boolean }
      hash_identifier: { Args: { _v: string }; Returns: string }
      is_after_hours: { Args: never; Returns: boolean }
      mask_identifier: { Args: { _v: string }; Returns: string }
      my_crushes: {
        Args: never
        Returns: {
          created_at: string
          id: string
          label: string
        }[]
      }
      my_matches: {
        Args: never
        Returns: {
          created_at: string
          id: string
          other_handle: string
        }[]
      }
      otp_auth_user: { Args: { _email: string }; Returns: string }
      remove_crush: { Args: { _id: string }; Returns: undefined }
      set_instagram: { Args: { _handle: string }; Returns: number }
      week_start_ist: { Args: never; Returns: string }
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
