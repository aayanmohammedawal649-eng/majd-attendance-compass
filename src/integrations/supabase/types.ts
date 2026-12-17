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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      activity_audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          changed_columns: string[]
          id: number
          occurred_at: string
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          changed_columns?: string[]
          id?: never
          occurred_at?: string
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          changed_columns?: string[]
          id?: never
          occurred_at?: string
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      announcements: {
        Row: {
          body: string
          class_id: string | null
          created_at: string
          created_by: string
          id: string
          is_published: boolean
          published_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          class_id?: string | null
          created_at?: string
          created_by?: string
          id?: string
          is_published?: boolean
          published_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          class_id?: string | null
          created_at?: string
          created_by?: string
          id?: string
          is_published?: boolean
          published_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          date: string
          id: string
          marked_by: string | null
          session: number
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          date: string
          id?: string
          marked_by?: string | null
          session?: number
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
          updated_at?: string
        }
        Update: {
          date?: string
          id?: string
          marked_by?: string | null
          session?: number
          status?: Database["public"]["Enums"]["attendance_status"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      behaviour_deductions: {
        Row: {
          category: string
          comment: string | null
          created_at: string
          created_by: string | null
          date: string
          id: string
          incident_time: string | null
          parent_notified_at: string | null
          points: number
          reason: string
          session: number | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          comment?: string | null
          created_at?: string
          created_by?: string | null
          date: string
          id?: string
          incident_time?: string | null
          parent_notified_at?: string | null
          points: number
          reason: string
          session?: number | null
          student_id: string
        }
        Update: {
          category?: string
          comment?: string | null
          created_at?: string
          created_by?: string | null
          date?: string
          id?: string
          incident_time?: string | null
          parent_notified_at?: string | null
          points?: number
          reason?: string
          session?: number | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "behaviour_deductions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      behaviour_marks: {
        Row: {
          date: string
          id: string
          marked_by: string | null
          points: number
          session: number
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          date: string
          id?: string
          marked_by?: string | null
          points: number
          session: number
          student_id: string
          updated_at?: string
        }
        Update: {
          date?: string
          id?: string
          marked_by?: string | null
          points?: number
          session?: number
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "behaviour_marks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          created_at: string
          id: string
          name: string
          teacher_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          teacher_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          teacher_id?: string | null
        }
        Relationships: []
      }
      guardian_students: {
        Row: {
          created_at: string
          guardian_id: string
          relationship: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guardian_id: string
          relationship?: string
          student_id: string
        }
        Update: {
          created_at?: string
          guardian_id?: string
          relationship?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guardian_students_guardian_id_fkey"
            columns: ["guardian_id"]
            isOneToOne: false
            referencedRelation: "guardians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guardian_students_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      guardians: {
        Row: {
          alt_phone: string | null
          consent: boolean
          created_at: string
          email: string | null
          full_name: string
          id: string
          preferred_method: Database["public"]["Enums"]["contact_method"]
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          alt_phone?: string | null
          consent?: boolean
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          preferred_method?: Database["public"]["Enums"]["contact_method"]
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          alt_phone?: string | null
          consent?: boolean
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          preferred_method?: Database["public"]["Enums"]["contact_method"]
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      lessons: {
        Row: {
          class_id: string
          end_time: string | null
          id: string
          name: string
          session: number
          start_time: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          end_time?: string | null
          id?: string
          name: string
          session: number
          start_time?: string | null
          updated_at?: string
        }
        Update: {
          class_id?: string
          end_time?: string | null
          id?: string
          name?: string
          session?: number
          start_time?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lessons_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          channel: Database["public"]["Enums"]["notification_channel"]
          contact_id: string | null
          created_at: string
          created_by: string | null
          guardian_id: string | null
          id: string
          kind: Database["public"]["Enums"]["notification_kind"]
          provider_message_id: string | null
          recipient: string
          sent_at: string | null
          source_key: string
          status: Database["public"]["Enums"]["notification_status"]
          status_note: string | null
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          channel: Database["public"]["Enums"]["notification_channel"]
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          guardian_id?: string | null
          id?: string
          kind: Database["public"]["Enums"]["notification_kind"]
          provider_message_id?: string | null
          recipient: string
          sent_at?: string | null
          source_key: string
          status?: Database["public"]["Enums"]["notification_status"]
          status_note?: string | null
          student_id: string
          updated_at?: string
        }
        Update: {
          body?: string
          channel?: Database["public"]["Enums"]["notification_channel"]
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          guardian_id?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["notification_kind"]
          provider_message_id?: string | null
          recipient?: string
          sent_at?: string | null
          source_key?: string
          status?: Database["public"]["Enums"]["notification_status"]
          status_note?: string | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "parent_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_guardian_id_fkey"
            columns: ["guardian_id"]
            isOneToOne: false
            referencedRelation: "guardians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_contacts: {
        Row: {
          alt_phone: string | null
          consent: boolean
          created_at: string
          email: string | null
          full_name: string
          id: string
          preferred_method: Database["public"]["Enums"]["contact_method"]
          relationship: string
          student_id: string
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          alt_phone?: string | null
          consent?: boolean
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          preferred_method?: Database["public"]["Enums"]["contact_method"]
          relationship?: string
          student_id: string
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          alt_phone?: string | null
          consent?: boolean
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          preferred_method?: Database["public"]["Enums"]["contact_method"]
          relationship?: string
          student_id?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "parent_contacts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string
          full_name?: string
          id: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
        }
        Relationships: []
      }
      school_settings: {
        Row: {
          contact_email: string | null
          contact_phone: string | null
          id: boolean
          logo_path: string | null
          school_name: string
          session_idle_minutes: number
          tagline: string | null
          updated_at: string
          updated_by: string | null
          welcome_tour_enabled: boolean
          welcome_tour_version: number
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          contact_phone?: string | null
          id?: boolean
          logo_path?: string | null
          school_name?: string
          session_idle_minutes?: number
          tagline?: string | null
          updated_at?: string
          updated_by?: string | null
          welcome_tour_enabled?: boolean
          welcome_tour_version?: number
        }
        Update: {
          contact_email?: string | null
          contact_phone?: string | null
          id?: boolean
          logo_path?: string | null
          school_name?: string
          session_idle_minutes?: number
          tagline?: string | null
          updated_at?: string
          updated_by?: string | null
          welcome_tour_enabled?: boolean
          welcome_tour_version?: number
        }
        Relationships: []
      }
      site_slides: {
        Row: {
          created_at: string
          description: string
          draft_description: string
          draft_image_path: string | null
          draft_title: string
          has_changes: boolean
          id: string
          image_path: string | null
          is_published: boolean
          position: number
          published_at: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          draft_description?: string
          draft_image_path?: string | null
          draft_title: string
          has_changes?: boolean
          id?: string
          image_path?: string | null
          is_published?: boolean
          position?: number
          published_at?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          draft_description?: string
          draft_image_path?: string | null
          draft_title?: string
          has_changes?: boolean
          id?: string
          image_path?: string | null
          is_published?: boolean
          position?: number
          published_at?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      staff_access: {
        Row: {
          added_by: string | null
          created_at: string
          email: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          email: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          added_by?: string | null
          created_at?: string
          email?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      students: {
        Row: {
          class_id: string
          created_at: string
          full_name: string
          id: string
          parent_email: string | null
          parent_id: string | null
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          full_name: string
          id?: string
          parent_email?: string | null
          parent_id?: string | null
        }
        Update: {
          class_id?: string
          created_at?: string
          full_name?: string
          id?: string
          parent_email?: string | null
          parent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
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
      apply_staff_access: {
        Args: { _email: string; _user_id: string }
        Returns: undefined
      }
      class_leaderboard: {
        Args: { _class_id: string; _from: string; _to: string }
        Returns: {
          deducted: number
          full_name: string
          sessions: number
          student_id: string
          total: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      parent_in_class: {
        Args: { _class_id: string; _user_id: string }
        Returns: boolean
      }
      parent_of_student: {
        Args: { _student_id: string; _user_id: string }
        Returns: boolean
      }
      school_leaderboard: {
        Args: { _from: string; _to: string }
        Returns: {
          class_id: string
          class_name: string
          deducted: number
          full_name: string
          sessions: number
          student_id: string
          total: number
        }[]
      }
      staff_has_access: { Args: { _user_id: string }; Returns: boolean }
      teaches_student: {
        Args: { _student_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "teacher" | "parent" | "super_admin"
      attendance_status: "present" | "absent" | "late"
      contact_method: "whatsapp" | "email" | "both"
      notification_channel: "whatsapp" | "email"
      notification_kind: "behaviour" | "absence" | "message"
      notification_status:
        | "pending"
        | "accepted"
        | "sent"
        | "delivered"
        | "read"
        | "failed"
        | "opened"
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
      app_role: ["admin", "teacher", "parent", "super_admin"],
      attendance_status: ["present", "absent", "late"],
      contact_method: ["whatsapp", "email", "both"],
      notification_channel: ["whatsapp", "email"],
      notification_kind: ["behaviour", "absence", "message"],
      notification_status: [
        "pending",
        "accepted",
        "sent",
        "delivered",
        "read",
        "failed",
        "opened",
      ],
    },
  },
} as const
