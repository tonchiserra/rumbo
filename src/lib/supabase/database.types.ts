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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      availabilities: {
        Row: {
          available_until: string
          driver_id: string
          town_id: string
          updated_at: string
        }
        Insert: {
          available_until: string
          driver_id: string
          town_id: string
          updated_at?: string
        }
        Update: {
          available_until?: string
          driver_id?: string
          town_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "availabilities_driver_fk"
            columns: ["driver_id", "town_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id", "town_id"]
          },
        ]
      }
      bus_companies: {
        Row: {
          cash_only: boolean
          created_at: string
          id: string
          name: string
          phone: string | null
          website: string | null
        }
        Insert: {
          cash_only?: boolean
          created_at?: string
          id?: string
          name: string
          phone?: string | null
          website?: string | null
        }
        Update: {
          cash_only?: boolean
          created_at?: string
          id?: string
          name?: string
          phone?: string | null
          website?: string | null
        }
        Relationships: []
      }
      bus_fares: {
        Row: {
          company_id: string
          created_at: string
          destination_locality: string
          id: string
          price: number
          town_id: string
          updated_on: string
        }
        Insert: {
          company_id: string
          created_at?: string
          destination_locality: string
          id?: string
          price: number
          town_id: string
          updated_on: string
        }
        Update: {
          company_id?: string
          created_at?: string
          destination_locality?: string
          id?: string
          price?: number
          town_id?: string
          updated_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "bus_fares_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "bus_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bus_fares_town_id_fkey"
            columns: ["town_id"]
            isOneToOne: false
            referencedRelation: "towns"
            referencedColumns: ["id"]
          },
        ]
      }
      bus_stops: {
        Row: {
          created_at: string
          id: string
          locality: string
          name: string
          town_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          locality: string
          name: string
          town_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          locality?: string
          name?: string
          town_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bus_stops_town_id_fkey"
            columns: ["town_id"]
            isOneToOne: false
            referencedRelation: "towns"
            referencedColumns: ["id"]
          },
        ]
      }
      bus_trip_stops: {
        Row: {
          day_offset: number
          departs_at: string
          stop_id: string
          stop_sequence: number
          trip_id: string
        }
        Insert: {
          day_offset?: number
          departs_at: string
          stop_id: string
          stop_sequence: number
          trip_id: string
        }
        Update: {
          day_offset?: number
          departs_at?: string
          stop_id?: string
          stop_sequence?: number
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bus_trip_stops_stop_id_fkey"
            columns: ["stop_id"]
            isOneToOne: false
            referencedRelation: "bus_stops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bus_trip_stops_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "bus_trips"
            referencedColumns: ["id"]
          },
        ]
      }
      bus_trips: {
        Row: {
          company_id: string
          created_at: string
          id: string
          notes: string | null
          route_name: string | null
          service_days: Database["public"]["Enums"]["bus_service_day"][]
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          notes?: string | null
          route_name?: string | null
          service_days: Database["public"]["Enums"]["bus_service_day"][]
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          route_name?: string | null
          service_days?: Database["public"]["Enums"]["bus_service_day"][]
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bus_trips_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "bus_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      carpools: {
        Row: {
          available_seats: number
          contact_name: string
          contact_phone: string
          contribution: number | null
          created_at: string
          departs_at: string
          destination: string
          id: string
          meeting_point: string | null
          notes: string | null
          origin: string
          status: Database["public"]["Enums"]["ride_status"]
          total_seats: number
          town_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          available_seats: number
          contact_name: string
          contact_phone: string
          contribution?: number | null
          created_at?: string
          departs_at: string
          destination: string
          id?: string
          meeting_point?: string | null
          notes?: string | null
          origin: string
          status?: Database["public"]["Enums"]["ride_status"]
          total_seats: number
          town_id: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          available_seats?: number
          contact_name?: string
          contact_phone?: string
          contribution?: number | null
          created_at?: string
          departs_at?: string
          destination?: string
          id?: string
          meeting_point?: string | null
          notes?: string | null
          origin?: string
          status?: Database["public"]["Enums"]["ride_status"]
          total_seats?: number
          town_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "carpools_town_id_fkey"
            columns: ["town_id"]
            isOneToOne: false
            referencedRelation: "towns"
            referencedColumns: ["id"]
          },
        ]
      }
      claim_attempts: {
        Row: {
          created_at: string
          id: number
          succeeded: boolean
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: never
          succeeded: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          succeeded?: boolean
          user_id?: string
        }
        Relationships: []
      }
      destinations: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
          town_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          town_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          town_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "destinations_town_id_fkey"
            columns: ["town_id"]
            isOneToOne: false
            referencedRelation: "towns"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_ratings: {
        Row: {
          created_at: string
          driver_id: string
          id: string
          score: number
        }
        Insert: {
          created_at?: string
          driver_id: string
          id?: string
          score: number
        }
        Update: {
          created_at?: string
          driver_id?: string
          id?: string
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "driver_ratings_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_services: {
        Row: {
          driver_id: string
          service_id: string
        }
        Insert: {
          driver_id: string
          service_id: string
        }
        Update: {
          driver_id?: string
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_services_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      drivers: {
        Row: {
          bio: string | null
          consented_at: string | null
          created_at: string
          id: string
          name: string
          phone: string
          photo_path: string | null
          slug: string
          source: Database["public"]["Enums"]["driver_source"]
          status: Database["public"]["Enums"]["driver_status"]
          town_id: string
          updated_at: string
          user_id: string | null
          vehicle_color: string | null
          vehicle_make: string | null
          vehicle_model: string | null
          vehicle_seats: number | null
          visible: boolean
          whatsapp: string | null
        }
        Insert: {
          bio?: string | null
          consented_at?: string | null
          created_at?: string
          id?: string
          name: string
          phone: string
          photo_path?: string | null
          slug: string
          source?: Database["public"]["Enums"]["driver_source"]
          status?: Database["public"]["Enums"]["driver_status"]
          town_id: string
          updated_at?: string
          user_id?: string | null
          vehicle_color?: string | null
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_seats?: number | null
          visible?: boolean
          whatsapp?: string | null
        }
        Update: {
          bio?: string | null
          consented_at?: string | null
          created_at?: string
          id?: string
          name?: string
          phone?: string
          photo_path?: string | null
          slug?: string
          source?: Database["public"]["Enums"]["driver_source"]
          status?: Database["public"]["Enums"]["driver_status"]
          town_id?: string
          updated_at?: string
          user_id?: string | null
          vehicle_color?: string | null
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_seats?: number | null
          visible?: boolean
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "drivers_town_id_fkey"
            columns: ["town_id"]
            isOneToOne: false
            referencedRelation: "towns"
            referencedColumns: ["id"]
          },
        ]
      }
      duty_shifts: {
        Row: {
          created_at: string
          date: string
          driver_id: string
          id: string
          period: Database["public"]["Enums"]["shift_period"]
          town_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          date: string
          driver_id: string
          id?: string
          period: Database["public"]["Enums"]["shift_period"]
          town_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          driver_id?: string
          id?: string
          period?: Database["public"]["Enums"]["shift_period"]
          town_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "duty_shifts_driver_fk"
            columns: ["driver_id", "town_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id", "town_id"]
          },
          {
            foreignKeyName: "duty_shifts_town_id_fkey"
            columns: ["town_id"]
            isOneToOne: false
            referencedRelation: "towns"
            referencedColumns: ["id"]
          },
        ]
      }
      fares: {
        Row: {
          created_at: string
          destination_id: string
          driver_id: string | null
          id: string
          note: string | null
          price: number
          town_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          destination_id: string
          driver_id?: string | null
          id?: string
          note?: string | null
          price: number
          town_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          destination_id?: string
          driver_id?: string | null
          id?: string
          note?: string | null
          price?: number
          town_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fares_destination_fk"
            columns: ["destination_id", "town_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id", "town_id"]
          },
          {
            foreignKeyName: "fares_driver_fk"
            columns: ["driver_id", "town_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id", "town_id"]
          },
          {
            foreignKeyName: "fares_town_id_fkey"
            columns: ["town_id"]
            isOneToOne: false
            referencedRelation: "towns"
            referencedColumns: ["id"]
          },
        ]
      }
      holidays: {
        Row: {
          date: string
          id: string
          name: string
          town_id: string | null
        }
        Insert: {
          date: string
          id?: string
          name: string
          town_id?: string | null
        }
        Update: {
          date?: string
          id?: string
          name?: string
          town_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "holidays_town_id_fkey"
            columns: ["town_id"]
            isOneToOne: false
            referencedRelation: "towns"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          created_by: string | null
          driver_id: string
          expires_at: string
          id: string
          token_hash: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          driver_id: string
          expires_at: string
          id?: string
          token_hash: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          driver_id?: string
          expires_at?: string
          id?: string
          token_hash?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invitations_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          id: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      ride_request_contacts: {
        Row: {
          created_at: string
          name: string
          phone: string
          request_id: string
        }
        Insert: {
          created_at?: string
          name: string
          phone: string
          request_id: string
        }
        Update: {
          created_at?: string
          name?: string
          phone?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ride_request_contacts_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "ride_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      ride_requests: {
        Row: {
          accepted_at: string | null
          created_at: string
          destination: string
          driver_id: string | null
          expires_at: string
          id: string
          notes: string | null
          origin: string
          passengers: number
          status: Database["public"]["Enums"]["ride_request_status"]
          town_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string
          destination: string
          driver_id?: string | null
          expires_at: string
          id?: string
          notes?: string | null
          origin: string
          passengers?: number
          status?: Database["public"]["Enums"]["ride_request_status"]
          town_id: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          destination?: string
          driver_id?: string | null
          expires_at?: string
          id?: string
          notes?: string | null
          origin?: string
          passengers?: number
          status?: Database["public"]["Enums"]["ride_request_status"]
          town_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ride_requests_driver_fk"
            columns: ["driver_id", "town_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id", "town_id"]
          },
          {
            foreignKeyName: "ride_requests_town_id_fkey"
            columns: ["town_id"]
            isOneToOne: false
            referencedRelation: "towns"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          created_at: string
          icon: string | null
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          icon?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      shared_rides: {
        Row: {
          available_seats: number
          created_at: string
          departs_at: string
          destination: string
          driver_id: string
          id: string
          meeting_point: string | null
          notes: string | null
          origin: string
          price_per_person: number
          status: Database["public"]["Enums"]["ride_status"]
          total_seats: number
          town_id: string
          updated_at: string
        }
        Insert: {
          available_seats: number
          created_at?: string
          departs_at: string
          destination: string
          driver_id: string
          id?: string
          meeting_point?: string | null
          notes?: string | null
          origin: string
          price_per_person: number
          status?: Database["public"]["Enums"]["ride_status"]
          total_seats: number
          town_id: string
          updated_at?: string
        }
        Update: {
          available_seats?: number
          created_at?: string
          departs_at?: string
          destination?: string
          driver_id?: string
          id?: string
          meeting_point?: string | null
          notes?: string | null
          origin?: string
          price_per_person?: number
          status?: Database["public"]["Enums"]["ride_status"]
          total_seats?: number
          town_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_rides_driver_fk"
            columns: ["driver_id", "town_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id", "town_id"]
          },
          {
            foreignKeyName: "shared_rides_town_id_fkey"
            columns: ["town_id"]
            isOneToOne: false
            referencedRelation: "towns"
            referencedColumns: ["id"]
          },
        ]
      }
      towns: {
        Row: {
          active: boolean
          created_at: string
          day_shift_start: string
          id: string
          name: string
          night_shift_start: string
          province: string
          slug: string
          time_zone: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          day_shift_start?: string
          id?: string
          name: string
          night_shift_start?: string
          province: string
          slug: string
          time_zone?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          day_shift_start?: string
          id?: string
          name?: string
          night_shift_start?: string
          province?: string
          slug?: string
          time_zone?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_ride_request: { Args: { p_request_id: string }; Returns: string }
      claim_invitation: { Args: { p_token: string }; Returns: string }
      create_invitation: { Args: { p_driver_id: string }; Returns: string }
      create_ride_request: {
        Args: {
          p_contact_name: string
          p_contact_phone: string
          p_destination: string
          p_notes: string
          p_origin: string
          p_passengers: number
          p_town_id: string
        }
        Returns: string
      }
      driver_rating_summaries: {
        Args: { p_town_id: string }
        Returns: {
          average_score: number
          driver_id: string
          rating_count: number
        }[]
      }
      open_ride_requests: {
        Args: never
        Returns: {
          created_at: string
          destination: string
          expires_at: string
          id: string
          notes: string
          origin: string
          passengers: number
        }[]
      }
      preview_invitation: {
        Args: { p_token: string }
        Returns: {
          driver_id: string
          name: string
          photo_path: string
          town: string
        }[]
      }
      public_duty_shifts: {
        Args: { p_from: string; p_to: string; p_town_slug: string }
        Returns: {
          date: string
          driver_id: string
          name: string
          period: Database["public"]["Enums"]["shift_period"]
          phone: string
          photo_path: string
          slug: string
          whatsapp: string
        }[]
      }
    }
    Enums: {
      bus_service_day: "weekday" | "saturday" | "sunday"
      driver_source: "admin" | "signup"
      driver_status: "pending" | "active" | "suspended"
      ride_request_status: "open" | "accepted" | "cancelled"
      ride_status: "published" | "cancelled"
      shift_period: "day" | "night"
      user_role: "driver" | "admin"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      bus_service_day: ["weekday", "saturday", "sunday"],
      driver_source: ["admin", "signup"],
      driver_status: ["pending", "active", "suspended"],
      ride_request_status: ["open", "accepted", "cancelled"],
      ride_status: ["published", "cancelled"],
      shift_period: ["day", "night"],
      user_role: ["driver", "admin"],
    },
  },
} as const
