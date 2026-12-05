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
      activity_logs: {
        Row: {
          activity: string
          actor_id: string | null
          created_at: string | null
          details: Json | null
          id: string
        }
        ComputedFields: never
        Insert: {
          activity: string
          actor_id?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string
        }
        Update: {
          activity?: string
          actor_id?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string
        }
        Relationships: []
      }
      cash_transactions: {
        Row: {
          account: string
          amount: number
          category: string | null
          created_at: string
          created_by: string | null
          id: string
          kind: string
          note: string | null
          occurred_on: string
          recipient: string | null
          to_account: string | null
        }
        ComputedFields: never
        Insert: {
          account: string
          amount: number
          category?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          note?: string | null
          occurred_on?: string
          recipient?: string | null
          to_account?: string | null
        }
        Update: {
          account?: string
          amount?: number
          category?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          note?: string | null
          occurred_on?: string
          recipient?: string | null
          to_account?: string | null
        }
        Relationships: []
      }
      homes: {
        Row: {
          address_detail: string | null
          block_name: string | null
          created_at: string | null
          house_code: string
          id: string
          is_active: boolean | null
        }
        ComputedFields: never
        Insert: {
          address_detail?: string | null
          block_name?: string | null
          created_at?: string | null
          house_code: string
          id?: string
          is_active?: boolean | null
        }
        Update: {
          address_detail?: string | null
          block_name?: string | null
          created_at?: string | null
          house_code?: string
          id?: string
          is_active?: boolean | null
        }
        Relationships: []
      }
      invoices: {
        Row: {
          amount: number
          created_at: string | null
          due_date: string
          home_id: string
          id: string
          period: string
          status: string
          tariff_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          due_date: string
          home_id: string
          id?: string
          period: string
          status?: string
          tariff_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          due_date?: string
          home_id?: string
          id?: string
          period?: string
          status?: string
          tariff_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_tariff_id_fkey"
            columns: ["tariff_id"]
            isOneToOne: false
            referencedRelation: "tariffs"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_logs: {
        Row: {
          created_at: string | null
          home_id: string | null
          id: string
          message_status: string
          message_type: string
          phone: string | null
          provider_reference: string | null
          sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          home_id?: string | null
          id?: string
          message_status?: string
          message_type: string
          phone?: string | null
          provider_reference?: string | null
          sent_at?: string | null
        }
        Update: {
          created_at?: string | null
          home_id?: string | null
          id?: string
          message_status?: string
          message_type?: string
          phone?: string | null
          provider_reference?: string | null
          sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_logs_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_allocations: {
        Row: {
          amount: number
          id: string
          invoice_id: string
          payment_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          id?: string
          invoice_id: string
          payment_id: string
        }
        Update: {
          amount?: number
          id?: string
          invoice_id?: string
          payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_allocations_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_allocations_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_submissions: {
        Row: {
          amount: number
          created_at: string
          home_id: string
          id: string
          payment_id: string | null
          proof_path: string
          reject_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sender_name: string
          status: string
          submitted_by: string
          transfer_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          home_id: string
          id?: string
          payment_id?: string | null
          proof_path: string
          reject_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender_name: string
          status?: string
          submitted_by: string
          transfer_date: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          home_id?: string
          id?: string
          payment_id?: string | null
          proof_path?: string
          reject_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender_name?: string
          status?: string
          submitted_by?: string
          transfer_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_submissions_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_submissions_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string | null
          gateway: string | null
          gateway_reference: string | null
          home_id: string
          id: string
          paid_at: string | null
          payment_method: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          gateway?: string | null
          gateway_reference?: string | null
          home_id: string
          id?: string
          paid_at?: string | null
          payment_method?: string | null
          status?: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          gateway?: string | null
          gateway_reference?: string | null
          home_id?: string
          id?: string
          paid_at?: string | null
          payment_method?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          full_name: string | null
          home_id: string | null
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          full_name?: string | null
          home_id?: string | null
          id: string
          role?: string
        }
        Update: {
          created_at?: string | null
          full_name?: string | null
          home_id?: string | null
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
        ]
      }
      resident_account_slots: {
        Row: {
          account_kind: string
          created_at: string
          full_name: string | null
          home_id: string
          id: string
          phone: string | null
          resident_id: string | null
          status: string
          updated_at: string
          user_id: string | null
          username: string
          whatsapp_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          account_kind: string
          created_at?: string
          full_name?: string | null
          home_id: string
          id?: string
          phone?: string | null
          resident_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
          username: string
          whatsapp_enabled?: boolean
        }
        Update: {
          account_kind?: string
          created_at?: string
          full_name?: string | null
          home_id?: string
          id?: string
          phone?: string | null
          resident_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
          username?: string
          whatsapp_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "resident_account_slots_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resident_account_slots_resident_id_fkey"
            columns: ["resident_id"]
            isOneToOne: false
            referencedRelation: "residents"
            referencedColumns: ["id"]
          },
        ]
      }
      resident_import: {
        Row: {
          full_name: string
          house_code: string
        }
        ComputedFields: never
        Insert: {
          full_name: string
          house_code: string
        }
        Update: {
          full_name?: string
          house_code?: string
        }
        Relationships: []
      }
      resident_registration_catalog: {
        Row: {
          account_kind: string
          available: boolean
          created_at: string
          home_id: string
          house_code: string
          is_active: boolean
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          account_kind: string
          available: boolean
          created_at?: string
          home_id: string
          house_code: string
          is_active: boolean
          updated_at?: string
          username: string
        }
        Update: {
          account_kind?: string
          available?: boolean
          created_at?: string
          home_id?: string
          house_code?: string
          is_active?: boolean
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      residents: {
        Row: {
          change_note: string | null
          created_at: string | null
          email: string | null
          full_name: string
          home_id: string | null
          id: string
          is_active: boolean | null
          is_head_of_family: boolean | null
          phone: string | null
          resident_type: string
          valid_from: string | null
          valid_until: string | null
          whatsapp_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          change_note?: string | null
          created_at?: string | null
          email?: string | null
          full_name: string
          home_id?: string | null
          id?: string
          is_active?: boolean | null
          is_head_of_family?: boolean | null
          phone?: string | null
          resident_type?: string
          valid_from?: string | null
          valid_until?: string | null
          whatsapp_enabled?: boolean
        }
        Update: {
          change_note?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string
          home_id?: string | null
          id?: string
          is_active?: boolean | null
          is_head_of_family?: boolean | null
          phone?: string | null
          resident_type?: string
          valid_from?: string | null
          valid_until?: string | null
          whatsapp_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "residents_home_id_fkey"
            columns: ["home_id"]
            isOneToOne: false
            referencedRelation: "homes"
            referencedColumns: ["id"]
          },
        ]
      }
      rt_bank_account: {
        Row: {
          account_name: string
          account_number: string
          bank_name: string
          id: boolean
          transfer_note: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          account_name?: string
          account_number?: string
          bank_name?: string
          id?: boolean
          transfer_note?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          account_name?: string
          account_number?: string
          bank_name?: string
          id?: boolean
          transfer_note?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      tariffs: {
        Row: {
          amount: number
          created_at: string | null
          due_day: number
          effective_from: string
          effective_until: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          due_day?: number
          effective_from: string
          effective_until?: string | null
          id?: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          due_day?: number
          effective_from?: string
          effective_until?: string | null
          id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_resident_slot: {
        Args: { p_actor_id: string; p_username: string }
        Returns: undefined
      }
      change_home_owner: {
        Args: {
          p_effective_date: string
          p_home_id: string
          p_new_full_name: string
        }
        Returns: string
      }
      claim_resident_slot: {
        Args: {
          p_full_name: string
          p_phone: string
          p_user_id: string
          p_username: string
          p_whatsapp_enabled: boolean
        }
        Returns: undefined
      }
      current_app_role: { Args: Record<PropertyKey, never>; Returns: string }
      current_home_id: { Args: Record<PropertyKey, never>; Returns: string }
      provision_app_account: {
        Args: {
          p_actor_id: string
          p_full_name: string
          p_home_id: string
          p_role: string
          p_user_id: string
        }
        Returns: undefined
      }
      release_resident_slot: {
        Args: { p_actor_id: string; p_user_id: string; p_username: string }
        Returns: undefined
      }
      resident_registration_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_kind: string
          available: boolean
          home_id: string
          house_code: string
          username: string
        }[]
      }
      test_ipl: { Args: Record<PropertyKey, never>; Returns: string }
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
