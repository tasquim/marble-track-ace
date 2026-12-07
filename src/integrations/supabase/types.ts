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
      financial_entries: {
        Row: {
          amount: number
          category: string | null
          created_at: string
          created_by: string
          description: string
          entry_date: string
          entry_type: Database["public"]["Enums"]["financial_entry_type"]
          id: string
          notes: string | null
          production_job_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          created_at?: string
          created_by: string
          description: string
          entry_date?: string
          entry_type: Database["public"]["Enums"]["financial_entry_type"]
          id?: string
          notes?: string | null
          production_job_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string
          created_by?: string
          description?: string
          entry_date?: string
          entry_type?: Database["public"]["Enums"]["financial_entry_type"]
          id?: string
          notes?: string | null
          production_job_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_entries_production_job_id_fkey"
            columns: ["production_job_id"]
            isOneToOne: false
            referencedRelation: "production_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      materials: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          price_per_m2: number
          slab_height_cm: number
          slab_photo: string | null
          slab_width_cm: number
          stone_reference: string | null
          surface_finish: string
          texture: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          price_per_m2?: number
          slab_height_cm?: number
          slab_photo?: string | null
          slab_width_cm?: number
          stone_reference?: string | null
          surface_finish?: string
          texture?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          price_per_m2?: number
          slab_height_cm?: number
          slab_photo?: string | null
          slab_width_cm?: number
          stone_reference?: string | null
          surface_finish?: string
          texture?: string
        }
        Relationships: []
      }
      production_jobs: {
        Row: {
          acabamento_finished_at: string | null
          acabamento_started_at: string | null
          address: string | null
          client_name: string
          corte_finished_at: string | null
          corte_started_at: string | null
          created_at: string
          created_by: string
          cutting_workers: string | null
          description: string
          due_date: string
          finishing_workers: string | null
          id: string
          instalacao_finished_at: string | null
          instalacao_started_at: string | null
          installation_workers: string | null
          job_kind: string
          material_id: string | null
          notes: string | null
          payment_details: string | null
          phone: string | null
          photo_back_url: string | null
          photo_summary: string | null
          photo_summary_approved_at: string | null
          photo_summary_draft: string | null
          photo_url: string | null
          seller: string
          stage: Database["public"]["Enums"]["production_stage"]
          start_date: string
          total_amount: number | null
          updated_at: string
          work_order: string
        }
        ComputedFields: never
        Insert: {
          acabamento_finished_at?: string | null
          acabamento_started_at?: string | null
          address?: string | null
          client_name: string
          corte_finished_at?: string | null
          corte_started_at?: string | null
          created_at?: string
          created_by: string
          cutting_workers?: string | null
          description: string
          due_date: string
          finishing_workers?: string | null
          id?: string
          instalacao_finished_at?: string | null
          instalacao_started_at?: string | null
          installation_workers?: string | null
          job_kind?: string
          material_id?: string | null
          notes?: string | null
          payment_details?: string | null
          phone?: string | null
          photo_back_url?: string | null
          photo_summary?: string | null
          photo_summary_approved_at?: string | null
          photo_summary_draft?: string | null
          photo_url?: string | null
          seller: string
          stage?: Database["public"]["Enums"]["production_stage"]
          start_date: string
          total_amount?: number | null
          updated_at?: string
          work_order: string
        }
        Update: {
          acabamento_finished_at?: string | null
          acabamento_started_at?: string | null
          address?: string | null
          client_name?: string
          corte_finished_at?: string | null
          corte_started_at?: string | null
          created_at?: string
          created_by?: string
          cutting_workers?: string | null
          description?: string
          due_date?: string
          finishing_workers?: string | null
          id?: string
          instalacao_finished_at?: string | null
          instalacao_started_at?: string | null
          installation_workers?: string | null
          job_kind?: string
          material_id?: string | null
          notes?: string | null
          payment_details?: string | null
          phone?: string | null
          photo_back_url?: string | null
          photo_summary?: string | null
          photo_summary_approved_at?: string | null
          photo_summary_draft?: string | null
          photo_url?: string | null
          seller?: string
          stage?: Database["public"]["Enums"]["production_stage"]
          start_date?: string
          total_amount?: number | null
          updated_at?: string
          work_order?: string
        }
        Relationships: [
          {
            foreignKeyName: "production_jobs_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_extras: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
          price: number
          unit: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
          price?: number
          unit?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
          price?: number
          unit?: string
        }
        Relationships: []
      }
      quote_shares: {
        Row: {
          active: boolean
          approved_at: string | null
          created_at: string
          id: string
          payload: NonNullable<Json>
          quote_id: string
          quote_updated_at: string
          token: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          approved_at?: string | null
          created_at?: string
          id?: string
          payload: NonNullable<Json>
          quote_id: string
          quote_updated_at: string
          token?: string
        }
        Update: {
          active?: boolean
          approved_at?: string | null
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          quote_id?: string
          quote_updated_at?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_shares_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: true
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          area_m2: number
          breakdown: NonNullable<Json>
          client_name: string
          created_at: string
          created_by: string
          id: string
          material_id: string | null
          model_id: string
          notes: string | null
          params: NonNullable<Json>
          phone: string | null
          status: string
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_m2?: number
          breakdown?: NonNullable<Json>
          client_name: string
          created_at?: string
          created_by: string
          id?: string
          material_id?: string | null
          model_id: string
          notes?: string | null
          params?: NonNullable<Json>
          phone?: string | null
          status?: string
          total?: number
          updated_at?: string
        }
        Update: {
          area_m2?: number
          breakdown?: NonNullable<Json>
          client_name?: string
          created_at?: string
          created_by?: string
          id?: string
          material_id?: string | null
          model_id?: string
          notes?: string | null
          params?: NonNullable<Json>
          phone?: string | null
          status?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotes_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
        ]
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
      approve_shared_quote: {
        Args: { _project: Json; _token: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_public_production_jobs: {
        Args: Record<PropertyKey, never>
        Returns: {
          client_name: string
          description: string
          due_date: string
          id: string
          seller: string
          stage: Database["public"]["Enums"]["production_stage"]
          start_date: string
          updated_at: string
          work_order: string
        }[]
      }
      list_public_production_jobs_with_material: {
        Args: Record<PropertyKey, never>
        Returns: {
          acabamento_finished_at: string
          acabamento_started_at: string
          client_name: string
          corte_finished_at: string
          corte_started_at: string
          cutting_workers: string
          description: string
          due_date: string
          finishing_workers: string
          id: string
          instalacao_finished_at: string
          instalacao_started_at: string
          installation_workers: string
          job_kind: string
          material_name: string
          photo_back_url: string
          photo_summary: string
          photo_url: string
          seller: string
          stage: Database["public"]["Enums"]["production_stage"]
          start_date: string
          updated_at: string
          work_order: string
        }[]
      }
      publish_quote_link: { Args: { _quote_id: string }; Returns: string }
      read_shared_quote: { Args: { _token: string }; Returns: Json }
    }
    Enums: {
      app_role: "manager"
      financial_entry_type: "entrada" | "saida"
      production_stage:
        | "aguardando"
        | "medicao"
        | "corte"
        | "acabamento"
        | "instalacao"
        | "concluido"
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
      app_role: ["manager"],
      financial_entry_type: ["entrada", "saida"],
      production_stage: [
        "aguardando",
        "medicao",
        "corte",
        "acabamento",
        "instalacao",
        "concluido",
      ],
    },
  },
} as const
