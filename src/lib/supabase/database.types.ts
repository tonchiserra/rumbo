
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "conductor_servicios": {
                  Row: {
                    "conductor_id": string,"servicio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conductor_id": string,"servicio_id": string
                  }
                  Update: {
                    "conductor_id"?: string,"servicio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conductor_servicios_conductor_id_fkey"
      columns: ["conductor_id"]
isOneToOne: false
      referencedRelation: "conductores"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conductor_servicios_servicio_id_fkey"
      columns: ["servicio_id"]
isOneToOne: false
      referencedRelation: "servicios"
      referencedColumns: ["id"]
    }
                  ]
                },"conductores": {
                  Row: {
                    "bio": string | null,"consentimiento_at": string | null,"created_at": string,"estado": Database["public"]['Enums']["estado_conductor"],"foto_path": string | null,"id": string,"localidad_id": string,"nombre": string,"origen": Database["public"]['Enums']["origen_conductor"],"slug": string,"telefono": string,"updated_at": string,"user_id": string | null,"vehiculo_color": string | null,"vehiculo_lugares": number | null,"vehiculo_marca": string | null,"vehiculo_modelo": string | null,"visible": boolean,"whatsapp": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bio"?: string | null,"consentimiento_at"?: string | null,"created_at"?: string,"estado"?: Database["public"]['Enums']["estado_conductor"],"foto_path"?: string | null,"id"?: string,"localidad_id": string,"nombre": string,"origen"?: Database["public"]['Enums']["origen_conductor"],"slug": string,"telefono": string,"updated_at"?: string,"user_id"?: string | null,"vehiculo_color"?: string | null,"vehiculo_lugares"?: number | null,"vehiculo_marca"?: string | null,"vehiculo_modelo"?: string | null,"visible"?: boolean,"whatsapp"?: string | null
                  }
                  Update: {
                    "bio"?: string | null,"consentimiento_at"?: string | null,"created_at"?: string,"estado"?: Database["public"]['Enums']["estado_conductor"],"foto_path"?: string | null,"id"?: string,"localidad_id"?: string,"nombre"?: string,"origen"?: Database["public"]['Enums']["origen_conductor"],"slug"?: string,"telefono"?: string,"updated_at"?: string,"user_id"?: string | null,"vehiculo_color"?: string | null,"vehiculo_lugares"?: number | null,"vehiculo_marca"?: string | null,"vehiculo_modelo"?: string | null,"visible"?: boolean,"whatsapp"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "conductores_localidad_id_fkey"
      columns: ["localidad_id"]
isOneToOne: false
      referencedRelation: "localidades"
      referencedColumns: ["id"]
    }
                  ]
                },"destinos": {
                  Row: {
                    "created_at": string,"id": string,"localidad_id": string,"nombre": string,"orden": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"localidad_id": string,"nombre": string,"orden"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"localidad_id"?: string,"nombre"?: string,"orden"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "destinos_localidad_id_fkey"
      columns: ["localidad_id"]
isOneToOne: false
      referencedRelation: "localidades"
      referencedColumns: ["id"]
    }
                  ]
                },"disponibilidades": {
                  Row: {
                    "conductor_id": string,"hasta": string,"localidad_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conductor_id": string,"hasta": string,"localidad_id": string,"updated_at"?: string
                  }
                  Update: {
                    "conductor_id"?: string,"hasta"?: string,"localidad_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "disponibilidades_conductor_fk"
      columns: ["conductor_id","localidad_id"]
isOneToOne: false
      referencedRelation: "conductores"
      referencedColumns: ["id","localidad_id"]
    }
                  ]
                },"intentos_reclamo": {
                  Row: {
                    "creado_at": string,"exitoso": boolean,"id": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_at"?: string,"exitoso": boolean,"id"?: never,"user_id": string
                  }
                  Update: {
                    "creado_at"?: string,"exitoso"?: boolean,"id"?: never,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"invitaciones": {
                  Row: {
                    "conductor_id": string,"creado_por": string | null,"created_at": string,"expira_at": string,"id": string,"token_hash": string,"usado_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "conductor_id": string,"creado_por"?: string | null,"created_at"?: string,"expira_at": string,"id"?: string,"token_hash": string,"usado_at"?: string | null
                  }
                  Update: {
                    "conductor_id"?: string,"creado_por"?: string | null,"created_at"?: string,"expira_at"?: string,"id"?: string,"token_hash"?: string,"usado_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitaciones_conductor_id_fkey"
      columns: ["conductor_id"]
isOneToOne: false
      referencedRelation: "conductores"
      referencedColumns: ["id"]
    }
                  ]
                },"localidades": {
                  Row: {
                    "activa": boolean,"created_at": string,"id": string,"inicio_turno_dia": string,"inicio_turno_noche": string,"nombre": string,"provincia": string,"slug": string,"updated_at": string,"zona_horaria": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activa"?: boolean,"created_at"?: string,"id"?: string,"inicio_turno_dia"?: string,"inicio_turno_noche"?: string,"nombre": string,"provincia": string,"slug": string,"updated_at"?: string,"zona_horaria"?: string
                  }
                  Update: {
                    "activa"?: boolean,"created_at"?: string,"id"?: string,"inicio_turno_dia"?: string,"inicio_turno_noche"?: string,"nombre"?: string,"provincia"?: string,"slug"?: string,"updated_at"?: string,"zona_horaria"?: string
                  }
                  Relationships: [
                    
                  ]
                },"perfiles": {
                  Row: {
                    "created_at": string,"id": string,"rol": Database["public"]['Enums']["rol_usuario"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id": string,"rol"?: Database["public"]['Enums']["rol_usuario"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"rol"?: Database["public"]['Enums']["rol_usuario"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"servicios": {
                  Row: {
                    "created_at": string,"icono": string | null,"id": string,"nombre": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"icono"?: string | null,"id"?: string,"nombre": string,"slug": string
                  }
                  Update: {
                    "created_at"?: string,"icono"?: string | null,"id"?: string,"nombre"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tarifas": {
                  Row: {
                    "actualizado_at": string,"conductor_id": string | null,"created_at": string,"destino_id": string,"id": string,"localidad_id": string,"nota": string | null,"precio": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_at"?: string,"conductor_id"?: string | null,"created_at"?: string,"destino_id": string,"id"?: string,"localidad_id": string,"nota"?: string | null,"precio": number
                  }
                  Update: {
                    "actualizado_at"?: string,"conductor_id"?: string | null,"created_at"?: string,"destino_id"?: string,"id"?: string,"localidad_id"?: string,"nota"?: string | null,"precio"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "tarifas_conductor_fk"
      columns: ["conductor_id","localidad_id"]
isOneToOne: false
      referencedRelation: "conductores"
      referencedColumns: ["id","localidad_id"]
    },{
      foreignKeyName: "tarifas_destino_fk"
      columns: ["destino_id","localidad_id"]
isOneToOne: false
      referencedRelation: "destinos"
      referencedColumns: ["id","localidad_id"]
    },{
      foreignKeyName: "tarifas_localidad_id_fkey"
      columns: ["localidad_id"]
isOneToOne: false
      referencedRelation: "localidades"
      referencedColumns: ["id"]
    }
                  ]
                },"turnos_guardia": {
                  Row: {
                    "conductor_id": string,"created_at": string,"fecha": string,"franja": Database["public"]['Enums']["franja_turno"],"id": string,"localidad_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conductor_id": string,"created_at"?: string,"fecha": string,"franja": Database["public"]['Enums']["franja_turno"],"id"?: string,"localidad_id": string,"updated_at"?: string
                  }
                  Update: {
                    "conductor_id"?: string,"created_at"?: string,"fecha"?: string,"franja"?: Database["public"]['Enums']["franja_turno"],"id"?: string,"localidad_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "turnos_guardia_conductor_fk"
      columns: ["conductor_id","localidad_id"]
isOneToOne: false
      referencedRelation: "conductores"
      referencedColumns: ["id","localidad_id"]
    },{
      foreignKeyName: "turnos_guardia_localidad_id_fkey"
      columns: ["localidad_id"]
isOneToOne: false
      referencedRelation: "localidades"
      referencedColumns: ["id"]
    }
                  ]
                },"viajes_compartidos": {
                  Row: {
                    "conductor_id": string,"created_at": string,"destino": string,"estado": Database["public"]['Enums']["estado_viaje"],"id": string,"localidad_id": string,"lugares_libres": number,"lugares_total": number,"notas": string | null,"origen": string,"precio_por_persona": number,"punto_encuentro": string | null,"sale_at": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conductor_id": string,"created_at"?: string,"destino": string,"estado"?: Database["public"]['Enums']["estado_viaje"],"id"?: string,"localidad_id": string,"lugares_libres": number,"lugares_total": number,"notas"?: string | null,"origen": string,"precio_por_persona": number,"punto_encuentro"?: string | null,"sale_at": string,"updated_at"?: string
                  }
                  Update: {
                    "conductor_id"?: string,"created_at"?: string,"destino"?: string,"estado"?: Database["public"]['Enums']["estado_viaje"],"id"?: string,"localidad_id"?: string,"lugares_libres"?: number,"lugares_total"?: number,"notas"?: string | null,"origen"?: string,"precio_por_persona"?: number,"punto_encuentro"?: string | null,"sale_at"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "viajes_compartidos_localidad_id_fkey"
      columns: ["localidad_id"]
isOneToOne: false
      referencedRelation: "localidades"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "viajes_conductor_fk"
      columns: ["conductor_id","localidad_id"]
isOneToOne: false
      referencedRelation: "conductores"
      referencedColumns: ["id","localidad_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "crear_invitacion":
{ Args: { "p_conductor_id": string }; Returns: string
                           },
"reclamar_invitacion":
{ Args: { "p_token": string }; Returns: string
                           },
"turnos_publicos":
{ Args: { "p_desde": string,"p_hasta": string,"p_localidad_slug": string }; Returns: {
              "conductor_id": string,"fecha": string,"foto_path": string,"franja": Database["public"]['Enums']["franja_turno"],"nombre": string,"slug": string,"telefono": string,"whatsapp": string
            }[]
                           },
"ver_invitacion":
{ Args: { "p_token": string }; Returns: {
              "conductor_id": string,"foto_path": string,"localidad": string,"nombre": string
            }[]
                           }
          }
          Enums: {
            "estado_conductor": "pendiente"|"activo"|"suspendido","estado_viaje": "publicado"|"cancelado","franja_turno": "dia"|"noche","origen_conductor": "admin"|"registro","rol_usuario": "conductor"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "estado_conductor": ["pendiente", "activo", "suspendido"],"estado_viaje": ["publicado", "cancelado"],"franja_turno": ["dia", "noche"],"origen_conductor": ["admin", "registro"],"rol_usuario": ["conductor", "admin"]
          }
        }
} as const
