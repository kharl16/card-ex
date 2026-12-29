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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_patches: {
        Row: {
          admin_user_id: string
          before_states: Json | null
          cards_affected: number
          created_at: string
          id: string
          patch_options: NonNullable<Json>
          results: NonNullable<Json>
          snapshot_template: Json | null
          status: string
          target_card_ids: NonNullable<Json>
          target_mode: string
          template_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_user_id: string
          before_states?: Json | null
          cards_affected?: number
          created_at?: string
          id?: string
          patch_options?: NonNullable<Json>
          results?: NonNullable<Json>
          snapshot_template?: Json | null
          status?: string
          target_card_ids?: NonNullable<Json>
          target_mode: string
          template_id?: string | null
        }
        Update: {
          admin_user_id?: string
          before_states?: Json | null
          cards_affected?: number
          created_at?: string
          id?: string
          patch_options?: NonNullable<Json>
          results?: NonNullable<Json>
          snapshot_template?: Json | null
          status?: string
          target_card_ids?: NonNullable<Json>
          target_mode?: string
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_patches_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "card_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_training_qa: {
        Row: {
          answer: string
          card_id: string | null
          created_at: string
          id: string
          is_active: boolean
          numbers_confirmed_at: string | null
          numbers_confirmed_by: string | null
          question: string
          sort_order: number | null
          source_caption: string | null
          source_category: string | null
          source_extracted_text: string | null
          source_image_id: string | null
          source_image_url: string | null
          source_image_url_2: string | null
          source_srp: string | null
          unverified_numbers: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          card_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          numbers_confirmed_at?: string | null
          numbers_confirmed_by?: string | null
          question: string
          sort_order?: number | null
          source_caption?: string | null
          source_category?: string | null
          source_extracted_text?: string | null
          source_image_id?: string | null
          source_image_url?: string | null
          source_image_url_2?: string | null
          source_srp?: string | null
          unverified_numbers?: string[]
          updated_at?: string
        }
        Update: {
          answer?: string
          card_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          numbers_confirmed_at?: string | null
          numbers_confirmed_by?: string | null
          question?: string
          sort_order?: number | null
          source_caption?: string | null
          source_category?: string | null
          source_extracted_text?: string | null
          source_image_id?: string | null
          source_image_url?: string | null
          source_image_url_2?: string | null
          source_srp?: string | null
          unverified_numbers?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_training_qa_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_training_qa_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_training_qa_history: {
        Row: {
          actor_id: string | null
          actor_name: string | null
          answer: string | null
          card_id: string | null
          confirmed_by_name: string | null
          created_at: string
          events: string[]
          hold_reason: string | null
          id: string
          is_active: boolean | null
          note: string | null
          numbers_confirmed_at: string | null
          numbers_confirmed_by: string | null
          previous_answer: string | null
          previous_question: string | null
          previous_source_caption: string | null
          previous_source_image_url: string | null
          qa_id: string
          question: string | null
          source_caption: string | null
          source_category: string | null
          source_image_id: string | null
          source_image_url: string | null
          unverified_numbers: string[]
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_name?: string | null
          answer?: string | null
          card_id?: string | null
          confirmed_by_name?: string | null
          created_at?: string
          events?: string[]
          hold_reason?: string | null
          id?: string
          is_active?: boolean | null
          note?: string | null
          numbers_confirmed_at?: string | null
          numbers_confirmed_by?: string | null
          previous_answer?: string | null
          previous_question?: string | null
          previous_source_caption?: string | null
          previous_source_image_url?: string | null
          qa_id: string
          question?: string | null
          source_caption?: string | null
          source_category?: string | null
          source_image_id?: string | null
          source_image_url?: string | null
          unverified_numbers?: string[]
        }
        Update: {
          actor_id?: string | null
          actor_name?: string | null
          answer?: string | null
          card_id?: string | null
          confirmed_by_name?: string | null
          created_at?: string
          events?: string[]
          hold_reason?: string | null
          id?: string
          is_active?: boolean | null
          note?: string | null
          numbers_confirmed_at?: string | null
          numbers_confirmed_by?: string | null
          previous_answer?: string | null
          previous_question?: string | null
          previous_source_caption?: string | null
          previous_source_image_url?: string | null
          qa_id?: string
          question?: string | null
          source_caption?: string | null
          source_category?: string | null
          source_image_id?: string | null
          source_image_url?: string | null
          unverified_numbers?: string[]
        }
        Relationships: []
      }
      ambassadors_library: {
        Row: {
          allowed_sites: string[] | null
          caption: string | null
          company_id: string | null
          created_at: string
          custom_fields: NonNullable<Json>
          drive_link: string | null
          drive_share_link: string | null
          endorser: string | null
          folder_name: string | null
          id: string
          is_active: boolean
          product_endorsed: string | null
          thumbnail: string | null
          updated_at: string
          video_file_url: string | null
          visibility_level: Database["public"]["Enums"]["visibility_level"]
        }
        ComputedFields: never
        Insert: {
          allowed_sites?: string[] | null
          caption?: string | null
          company_id?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          drive_link?: string | null
          drive_share_link?: string | null
          endorser?: string | null
          folder_name?: string | null
          id?: string
          is_active?: boolean
          product_endorsed?: string | null
          thumbnail?: string | null
          updated_at?: string
          video_file_url?: string | null
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
        }
        Update: {
          allowed_sites?: string[] | null
          caption?: string | null
          company_id?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          drive_link?: string | null
          drive_share_link?: string | null
          endorser?: string | null
          folder_name?: string | null
          id?: string
          is_active?: boolean
          product_endorsed?: string | null
          thumbnail?: string | null
          updated_at?: string
          video_file_url?: string | null
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
        }
        Relationships: [
          {
            foreignKeyName: "ambassadors_library_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_daily: {
        Row: {
          card_id: string
          cta_clicks: number | null
          day: string
          id: string
          qr_scans: number | null
          unique_views: number | null
          vcard_downloads: number | null
          views: number | null
        }
        ComputedFields: never
        Insert: {
          card_id: string
          cta_clicks?: number | null
          day: string
          id?: string
          qr_scans?: number | null
          unique_views?: number | null
          vcard_downloads?: number | null
          views?: number | null
        }
        Update: {
          card_id?: string
          cta_clicks?: number | null
          day?: string
          id?: string
          qr_scans?: number | null
          unique_views?: number | null
          vcard_downloads?: number | null
          views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "analytics_daily_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analytics_daily_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          value: string
        }
        Update: {
          key?: string
          value?: string
        }
        Relationships: []
      }
      auth_audit_log: {
        Row: {
          created_at: string
          device_fingerprint_hash: string | null
          device_label: string | null
          event_type: string
          id: string
          ip_hash: string | null
          metadata: Json | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_fingerprint_hash?: string | null
          device_label?: string | null
          event_type: string
          id?: string
          ip_hash?: string | null
          metadata?: Json | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          device_fingerprint_hash?: string | null
          device_label?: string | null
          event_type?: string
          id?: string
          ip_hash?: string | null
          metadata?: Json | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      auth_logs: {
        Row: {
          auth_provider: string | null
          browser: string | null
          country: string | null
          created_at: string
          id: string
          ip_address: string | null
          login_time: string | null
          operating_system: string | null
          signup_time: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          auth_provider?: string | null
          browser?: string | null
          country?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          login_time?: string | null
          operating_system?: string | null
          signup_time?: string | null
          user_id?: string | null
        }
        Update: {
          auth_provider?: string | null
          browser?: string | null
          country?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          login_time?: string | null
          operating_system?: string | null
          signup_time?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      availability_settings: {
        Row: {
          booking_enabled: boolean
          buffer_minutes: number
          created_at: string
          end_time: string
          id: string
          meeting_duration_minutes: number
          meeting_purposes: NonNullable<Json>
          start_time: string
          updated_at: string
          user_id: string
          working_days: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          booking_enabled?: boolean
          buffer_minutes?: number
          created_at?: string
          end_time?: string
          id?: string
          meeting_duration_minutes?: number
          meeting_purposes?: NonNullable<Json>
          start_time?: string
          updated_at?: string
          user_id: string
          working_days?: NonNullable<Json>
        }
        Update: {
          booking_enabled?: boolean
          buffer_minutes?: number
          created_at?: string
          end_time?: string
          id?: string
          meeting_duration_minutes?: number
          meeting_purposes?: NonNullable<Json>
          start_time?: string
          updated_at?: string
          user_id?: string
          working_days?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "availability_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bible_wisdom: {
        Row: {
          bible_book: string
          bible_translation: string
          business_principle: string
          chapter: number
          created_at: string
          day_number: number
          display_order: number
          id: string
          is_active: boolean
          reference: string
          reflection: string
          theme: string
          time_slot: string
          title: string
          updated_at: string
          verse: string
          verse_text: string
        }
        ComputedFields: never
        Insert: {
          bible_book: string
          bible_translation?: string
          business_principle: string
          chapter: number
          created_at?: string
          day_number: number
          display_order?: number
          id?: string
          is_active?: boolean
          reference: string
          reflection: string
          theme: string
          time_slot: string
          title: string
          updated_at?: string
          verse: string
          verse_text: string
        }
        Update: {
          bible_book?: string
          bible_translation?: string
          business_principle?: string
          chapter?: number
          created_at?: string
          day_number?: number
          display_order?: number
          id?: string
          is_active?: boolean
          reference?: string
          reflection?: string
          theme?: string
          time_slot?: string
          title?: string
          updated_at?: string
          verse?: string
          verse_text?: string
        }
        Relationships: []
      }
      bible_wisdom_favorites: {
        Row: {
          bible_wisdom_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bible_wisdom_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          bible_wisdom_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bible_wisdom_favorites_bible_wisdom_id_fkey"
            columns: ["bible_wisdom_id"]
            isOneToOne: false
            referencedRelation: "bible_wisdom"
            referencedColumns: ["id"]
          },
        ]
      }
      bible_wisdom_notification_prefs: {
        Row: {
          created_at: string
          evening_enabled: boolean
          midday_enabled: boolean
          morning_enabled: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evening_enabled?: boolean
          midday_enabled?: boolean
          morning_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          evening_enabled?: boolean
          midday_enabled?: boolean
          morning_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      brochure_templates: {
        Row: {
          company_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          payload: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          payload?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          payload?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      card_appointments: {
        Row: {
          appointment_date: string
          appointment_time: string
          card_id: string
          created_at: string
          id: string
          meeting_purpose: string | null
          owner_notified_at: string | null
          owner_user_id: string | null
          status: string
          updated_at: string
          visitor_email: string
          visitor_message: string | null
          visitor_name: string
          visitor_phone: string | null
        }
        ComputedFields: never
        Insert: {
          appointment_date: string
          appointment_time: string
          card_id: string
          created_at?: string
          id?: string
          meeting_purpose?: string | null
          owner_notified_at?: string | null
          owner_user_id?: string | null
          status?: string
          updated_at?: string
          visitor_email: string
          visitor_message?: string | null
          visitor_name: string
          visitor_phone?: string | null
        }
        Update: {
          appointment_date?: string
          appointment_time?: string
          card_id?: string
          created_at?: string
          id?: string
          meeting_purpose?: string | null
          owner_notified_at?: string | null
          owner_user_id?: string | null
          status?: string
          updated_at?: string
          visitor_email?: string
          visitor_message?: string | null
          visitor_name?: string
          visitor_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "card_appointments_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_appointments_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_appointments_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      card_availability_settings: {
        Row: {
          booking_enabled: boolean
          buffer_minutes: number
          card_id: string
          created_at: string
          end_time: string
          meeting_duration_minutes: number
          meeting_purposes: NonNullable<Json>
          start_time: string
          updated_at: string
          working_days: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          booking_enabled?: boolean
          buffer_minutes?: number
          card_id: string
          created_at?: string
          end_time?: string
          meeting_duration_minutes?: number
          meeting_purposes?: NonNullable<Json>
          start_time?: string
          updated_at?: string
          working_days?: NonNullable<Json>
        }
        Update: {
          booking_enabled?: boolean
          buffer_minutes?: number
          card_id?: string
          created_at?: string
          end_time?: string
          meeting_duration_minutes?: number
          meeting_purposes?: NonNullable<Json>
          start_time?: string
          updated_at?: string
          working_days?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "card_availability_settings_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: true
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_availability_settings_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: true
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
        ]
      }
      card_events: {
        Row: {
          card_id: string
          created_at: string | null
          id: string
          ip_hash: string | null
          kind: Database["public"]["Enums"]["event_kind"]
          referrer: string | null
          share_code: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string | null
          id?: string
          ip_hash?: string | null
          kind: Database["public"]["Enums"]["event_kind"]
          referrer?: string | null
          share_code?: string | null
          user_agent?: string | null
        }
        Update: {
          card_id?: string
          created_at?: string | null
          id?: string
          ip_hash?: string | null
          kind?: Database["public"]["Enums"]["event_kind"]
          referrer?: string | null
          share_code?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "card_events_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_events_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
        ]
      }
      card_global_brochure_overrides: {
        Row: {
          card_id: string
          created_at: string
          global_brochure_image_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string
          global_brochure_image_id: string
          id?: string
        }
        Update: {
          card_id?: string
          created_at?: string
          global_brochure_image_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_global_brochure_overrides_global_brochure_image_id_fkey"
            columns: ["global_brochure_image_id"]
            isOneToOne: false
            referencedRelation: "global_brochure_images"
            referencedColumns: ["id"]
          },
        ]
      }
      card_global_image_overrides: {
        Row: {
          card_id: string
          created_at: string
          global_image_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string
          global_image_id: string
          id?: string
        }
        Update: {
          card_id?: string
          created_at?: string
          global_image_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_global_image_overrides_global_image_id_fkey"
            columns: ["global_image_id"]
            isOneToOne: false
            referencedRelation: "global_product_images"
            referencedColumns: ["id"]
          },
        ]
      }
      card_global_package_overrides: {
        Row: {
          card_id: string
          created_at: string
          global_package_image_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string
          global_package_image_id: string
          id?: string
        }
        Update: {
          card_id?: string
          created_at?: string
          global_package_image_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_global_package_overrides_global_package_image_id_fkey"
            columns: ["global_package_image_id"]
            isOneToOne: false
            referencedRelation: "global_package_images"
            referencedColumns: ["id"]
          },
        ]
      }
      card_global_testimony_overrides: {
        Row: {
          card_id: string
          created_at: string
          global_testimony_image_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string
          global_testimony_image_id: string
          id?: string
        }
        Update: {
          card_id?: string
          created_at?: string
          global_testimony_image_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_global_testimony_overrides_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_global_testimony_overrides_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_global_testimony_overrides_global_testimony_image_id_fkey"
            columns: ["global_testimony_image_id"]
            isOneToOne: false
            referencedRelation: "global_testimony_images"
            referencedColumns: ["id"]
          },
        ]
      }
      card_images: {
        Row: {
          card_id: string
          created_at: string
          id: string
          sort_index: number
          url: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string
          id?: string
          sort_index?: number
          url: string
        }
        Update: {
          card_id?: string
          created_at?: string
          id?: string
          sort_index?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_images_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_images_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
        ]
      }
      card_layout_backups: {
        Row: {
          card_id: string
          created_at: string
          design: NonNullable<Json>
          is_redo: boolean
          layout_name: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string
          design: NonNullable<Json>
          is_redo?: boolean
          layout_name?: string | null
          user_id: string
        }
        Update: {
          card_id?: string
          created_at?: string
          design?: NonNullable<Json>
          is_redo?: boolean
          layout_name?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_layout_backups_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: true
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_layout_backups_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: true
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
        ]
      }
      card_links: {
        Row: {
          card_id: string
          created_at: string | null
          icon: string | null
          id: string
          kind: Database["public"]["Enums"]["link_kind"]
          label: string
          sort_index: number | null
          value: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string | null
          icon?: string | null
          id?: string
          kind: Database["public"]["Enums"]["link_kind"]
          label: string
          sort_index?: number | null
          value: string
        }
        Update: {
          card_id?: string
          created_at?: string | null
          icon?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["link_kind"]
          label?: string
          sort_index?: number | null
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_links_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "card_links_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
        ]
      }
      card_plans: {
        Row: {
          code: string
          created_at: string
          description: string | null
          has_reseller_access: boolean
          id: string
          is_active: boolean
          name: string
          profit: number
          referral_eligible: boolean
          retail_price: number
          updated_at: string
          wholesale_price: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          has_reseller_access?: boolean
          id?: string
          is_active?: boolean
          name: string
          profit: number
          referral_eligible?: boolean
          retail_price: number
          updated_at?: string
          wholesale_price: number
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          has_reseller_access?: boolean
          id?: string
          is_active?: boolean
          name?: string
          profit?: number
          referral_eligible?: boolean
          retail_price?: number
          updated_at?: string
          wholesale_price?: number
        }
        Relationships: []
      }
      card_templates: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          is_global: boolean
          layout_data: NonNullable<Json>
          name: string
          owner_id: string
          thumbnail_url: string | null
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_global?: boolean
          layout_data: NonNullable<Json>
          name: string
          owner_id: string
          thumbnail_url?: string | null
          updated_at?: string
          visibility?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_global?: boolean
          layout_data?: NonNullable<Json>
          name?: string
          owner_id?: string
          thumbnail_url?: string | null
          updated_at?: string
          visibility?: string
        }
        Relationships: []
      }
      cards: {
        Row: {
          ad_banner: Json | null
          avatar_url: string | null
          bio: string | null
          brochure_images: NonNullable<Json>
          card_type: string | null
          carousel_enabled: boolean
          carousel_settings: Json | null
          chatbot_name: string | null
          company: string | null
          company_id: string | null
          cover_url: string | null
          created_at: string
          custom_slug: string | null
          design_version: number
          disc_result: Json | null
          email: string | null
          first_name: string | null
          full_name: string
          id: string
          image_carousels: Json | null
          is_paid: boolean
          is_published: boolean | null
          is_template: boolean
          last_design_patch_id: string | null
          last_name: string | null
          linked_template_id: string | null
          location: string | null
          logo_url: string | null
          love_language_result: Json | null
          middle_name: string | null
          mindset_result: Json | null
          organization_id: string | null
          owner_name: string | null
          owner_referral_code: string | null
          package_images: NonNullable<Json>
          paid_at: string | null
          paid_overridden_by_admin: boolean
          phone: string | null
          plan_id: string | null
          prefix: string | null
          product_images: Json | null
          products_carousel_url: string | null
          products_carousel_url_digits: string | null
          public_url: string | null
          published_at: string | null
          qr_code_url: string | null
          referred_by_code: string | null
          referred_by_name: string | null
          referred_by_user_id: string | null
          share_url: string | null
          show_daily_quote: boolean
          show_referral_earnings: boolean
          showcase_display_mode: string
          slug: string
          social_links: Json | null
          suffix: string | null
          testimony_images: NonNullable<Json>
          theme: Json | null
          title: string | null
          trial_ends_at: string | null
          unique_views: number | null
          updated_at: string
          user_id: string
          vcard_url: string | null
          video_items: NonNullable<Json>
          views_count: number | null
          wallet_pass_url: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          ad_banner?: Json | null
          avatar_url?: string | null
          bio?: string | null
          brochure_images?: NonNullable<Json>
          card_type?: string | null
          carousel_enabled?: boolean
          carousel_settings?: Json | null
          chatbot_name?: string | null
          company?: string | null
          company_id?: string | null
          cover_url?: string | null
          created_at?: string
          custom_slug?: string | null
          design_version?: number
          disc_result?: Json | null
          email?: string | null
          first_name?: string | null
          full_name: string
          id?: string
          image_carousels?: Json | null
          is_paid?: boolean
          is_published?: boolean | null
          is_template?: boolean
          last_design_patch_id?: string | null
          last_name?: string | null
          linked_template_id?: string | null
          location?: string | null
          logo_url?: string | null
          love_language_result?: Json | null
          middle_name?: string | null
          mindset_result?: Json | null
          organization_id?: string | null
          owner_name?: string | null
          owner_referral_code?: string | null
          package_images?: NonNullable<Json>
          paid_at?: string | null
          paid_overridden_by_admin?: boolean
          phone?: string | null
          plan_id?: string | null
          prefix?: string | null
          product_images?: Json | null
          products_carousel_url?: never
          products_carousel_url_digits?: never
          public_url?: string | null
          published_at?: string | null
          qr_code_url?: string | null
          referred_by_code?: string | null
          referred_by_name?: string | null
          referred_by_user_id?: string | null
          share_url?: string | null
          show_daily_quote?: boolean
          show_referral_earnings?: boolean
          showcase_display_mode?: string
          slug: string
          social_links?: Json | null
          suffix?: string | null
          testimony_images?: NonNullable<Json>
          theme?: Json | null
          title?: string | null
          trial_ends_at?: string | null
          unique_views?: number | null
          updated_at?: string
          user_id: string
          vcard_url?: string | null
          video_items?: NonNullable<Json>
          views_count?: number | null
          wallet_pass_url?: string | null
          website?: string | null
        }
        Update: {
          ad_banner?: Json | null
          avatar_url?: string | null
          bio?: string | null
          brochure_images?: NonNullable<Json>
          card_type?: string | null
          carousel_enabled?: boolean
          carousel_settings?: Json | null
          chatbot_name?: string | null
          company?: string | null
          company_id?: string | null
          cover_url?: string | null
          created_at?: string
          custom_slug?: string | null
          design_version?: number
          disc_result?: Json | null
          email?: string | null
          first_name?: string | null
          full_name?: string
          id?: string
          image_carousels?: Json | null
          is_paid?: boolean
          is_published?: boolean | null
          is_template?: boolean
          last_design_patch_id?: string | null
          last_name?: string | null
          linked_template_id?: string | null
          location?: string | null
          logo_url?: string | null
          love_language_result?: Json | null
          middle_name?: string | null
          mindset_result?: Json | null
          organization_id?: string | null
          owner_name?: string | null
          owner_referral_code?: string | null
          package_images?: NonNullable<Json>
          paid_at?: string | null
          paid_overridden_by_admin?: boolean
          phone?: string | null
          plan_id?: string | null
          prefix?: string | null
          product_images?: Json | null
          products_carousel_url?: never
          products_carousel_url_digits?: never
          public_url?: string | null
          published_at?: string | null
          qr_code_url?: string | null
          referred_by_code?: string | null
          referred_by_name?: string | null
          referred_by_user_id?: string | null
          share_url?: string | null
          show_daily_quote?: boolean
          show_referral_earnings?: boolean
          showcase_display_mode?: string
          slug?: string
          social_links?: Json | null
          suffix?: string | null
          testimony_images?: NonNullable<Json>
          theme?: Json | null
          title?: string | null
          trial_ends_at?: string | null
          unique_views?: number | null
          updated_at?: string
          user_id?: string
          vcard_url?: string | null
          video_items?: NonNullable<Json>
          views_count?: number | null
          wallet_pass_url?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cards_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cards_last_design_patch_id_fkey"
            columns: ["last_design_patch_id"]
            isOneToOne: false
            referencedRelation: "admin_patches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cards_linked_template_id_fkey"
            columns: ["linked_template_id"]
            isOneToOne: false
            referencedRelation: "card_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cards_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "card_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cards_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "card_plans_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          brand_color: string | null
          created_at: string
          id: string
          is_active: boolean
          is_default: boolean
          logo_url: string | null
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand_color?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          logo_url?: string | null
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          brand_color?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          logo_url?: string | null
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_quotes: {
        Row: {
          author: string
          business_action: string | null
          company_id: string | null
          created_at: string
          id: string
          is_active: boolean
          sort_index: number
          source_url: string | null
          text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author?: string
          business_action?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          sort_index?: number
          source_url?: string | null
          text: string
          updated_at?: string
        }
        Update: {
          author?: string
          business_action?: string | null
          company_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          sort_index?: number
          source_url?: string | null
          text?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_quotes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      device_approval_requests: {
        Row: {
          approval_token: string | null
          approved_by_device_id: string | null
          created_at: string
          device_fingerprint_hash: string
          device_label: string | null
          expires_at: string
          id: string
          ip_hash: string | null
          metadata: Json | null
          resolved_at: string | null
          status: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approval_token?: string | null
          approved_by_device_id?: string | null
          created_at?: string
          device_fingerprint_hash: string
          device_label?: string | null
          expires_at?: string
          id?: string
          ip_hash?: string | null
          metadata?: Json | null
          resolved_at?: string | null
          status?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          approval_token?: string | null
          approved_by_device_id?: string | null
          created_at?: string
          device_fingerprint_hash?: string
          device_label?: string | null
          expires_at?: string
          id?: string
          ip_hash?: string | null
          metadata?: Json | null
          resolved_at?: string | null
          status?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_approval_requests_approved_by_device_id_fkey"
            columns: ["approved_by_device_id"]
            isOneToOne: false
            referencedRelation: "trusted_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      directory_entries: {
        Row: {
          address: string | null
          allowed_sites: string[] | null
          caption: string | null
          company_id: string | null
          created_at: string
          custom_fields: NonNullable<Json>
          facebook_page: string | null
          id: number
          is_active: boolean
          location: string | null
          location_image_url: string | null
          maps_link: string | null
          operating_hours: string | null
          owner: string | null
          owner_photo_url: string | null
          phone_1: string | null
          phone_2: string | null
          phone_3: string | null
          sites: string | null
          sort_order: number | null
          updated_at: string
          visibility_level: Database["public"]["Enums"]["visibility_level"]
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          allowed_sites?: string[] | null
          caption?: string | null
          company_id?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          facebook_page?: string | null
          id?: number
          is_active?: boolean
          location?: string | null
          location_image_url?: string | null
          maps_link?: string | null
          operating_hours?: string | null
          owner?: string | null
          owner_photo_url?: string | null
          phone_1?: string | null
          phone_2?: string | null
          phone_3?: string | null
          sites?: string | null
          sort_order?: number | null
          updated_at?: string
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
        }
        Update: {
          address?: string | null
          allowed_sites?: string[] | null
          caption?: string | null
          company_id?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          facebook_page?: string | null
          id?: number
          is_active?: boolean
          location?: string | null
          location_image_url?: string | null
          maps_link?: string | null
          operating_hours?: string | null
          owner?: string | null
          owner_photo_url?: string | null
          phone_1?: string | null
          phone_2?: string | null
          phone_3?: string | null
          sites?: string | null
          sort_order?: number | null
          updated_at?: string
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
        }
        Relationships: [
          {
            foreignKeyName: "directory_entries_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      files_repository: {
        Row: {
          allowed_sites: string[] | null
          caption: string | null
          check_match: string | null
          company_id: string | null
          created_at: string
          custom_fields: NonNullable<Json>
          description: string | null
          drive_link_download: string | null
          drive_link_share: string | null
          file_name: string
          folder_name: string | null
          give_me_5: string | null
          id: number
          images: string | null
          images_2: string | null
          infinity: string | null
          is_active: boolean
          just_4_you: string | null
          package_points_smc: string | null
          price_dp: string | null
          price_srp: string | null
          rqv: string | null
          sort_order: number | null
          unilevel_points: number | null
          updated_at: string
          view_video_url: string | null
          visibility_level: Database["public"]["Enums"]["visibility_level"]
          wholesale_package_commission: string | null
        }
        ComputedFields: never
        Insert: {
          allowed_sites?: string[] | null
          caption?: string | null
          check_match?: string | null
          company_id?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          description?: string | null
          drive_link_download?: string | null
          drive_link_share?: string | null
          file_name: string
          folder_name?: string | null
          give_me_5?: string | null
          id?: number
          images?: string | null
          images_2?: string | null
          infinity?: string | null
          is_active?: boolean
          just_4_you?: string | null
          package_points_smc?: string | null
          price_dp?: string | null
          price_srp?: string | null
          rqv?: string | null
          sort_order?: number | null
          unilevel_points?: number | null
          updated_at?: string
          view_video_url?: string | null
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
          wholesale_package_commission?: string | null
        }
        Update: {
          allowed_sites?: string[] | null
          caption?: string | null
          check_match?: string | null
          company_id?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          description?: string | null
          drive_link_download?: string | null
          drive_link_share?: string | null
          file_name?: string
          folder_name?: string | null
          give_me_5?: string | null
          id?: number
          images?: string | null
          images_2?: string | null
          infinity?: string | null
          is_active?: boolean
          just_4_you?: string | null
          package_points_smc?: string | null
          price_dp?: string | null
          price_srp?: string | null
          rqv?: string | null
          sort_order?: number | null
          unilevel_points?: number | null
          updated_at?: string
          view_video_url?: string | null
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
          wholesale_package_commission?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "files_repository_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      free_access_email_log: {
        Row: {
          card_id: string | null
          created_at: string
          error: string | null
          id: string
          is_test: boolean
          kind: string
          recipient: string | null
          resend_id: string | null
          sent_at: string
          status: string
          status_updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          created_at?: string
          error?: string | null
          id?: string
          is_test?: boolean
          kind: string
          recipient?: string | null
          resend_id?: string | null
          sent_at?: string
          status?: string
          status_updated_at?: string
          user_id: string
        }
        Update: {
          card_id?: string | null
          created_at?: string
          error?: string | null
          id?: string
          is_test?: boolean
          kind?: string
          recipient?: string | null
          resend_id?: string | null
          sent_at?: string
          status?: string
          status_updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      free_access_email_tests: {
        Row: {
          activate_url: string | null
          delivery_checked_at: string | null
          delivery_status: string | null
          error: string | null
          id: string
          kind: string
          recipient: string | null
          requested_at: string
          resend_id: string | null
          sent_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activate_url?: string | null
          delivery_checked_at?: string | null
          delivery_status?: string | null
          error?: string | null
          id?: string
          kind: string
          recipient?: string | null
          requested_at?: string
          resend_id?: string | null
          sent_at?: string | null
          user_id: string
        }
        Update: {
          activate_url?: string | null
          delivery_checked_at?: string | null
          delivery_status?: string | null
          error?: string | null
          id?: string
          kind?: string
          recipient?: string | null
          requested_at?: string
          resend_id?: string | null
          sent_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      free_access_grants: {
        Row: {
          card_id: string | null
          ended_notice_sent_at: string | null
          ends_at: string | null
          granted_at: string
          reminder_sent_at: string | null
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          ended_notice_sent_at?: string | null
          ends_at?: string | null
          granted_at?: string
          reminder_sent_at?: string | null
          source?: string
          user_id: string
        }
        Update: {
          card_id?: string | null
          ended_notice_sent_at?: string | null
          ends_at?: string | null
          granted_at?: string
          reminder_sent_at?: string | null
          source?: string
          user_id?: string
        }
        Relationships: []
      }
      gcash_payment_settings: {
        Row: {
          account_name: string
          enabled: boolean
          gcash_number: string
          id: boolean
          instructions: string | null
          qr_image_url: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          account_name?: string
          enabled?: boolean
          gcash_number?: string
          id?: boolean
          instructions?: string | null
          qr_image_url?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          account_name?: string
          enabled?: boolean
          gcash_number?: string
          id?: boolean
          instructions?: string | null
          qr_image_url?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      gcash_payment_submissions: {
        Row: {
          amount: number
          card_id: string
          created_at: string
          id: string
          payment_id: string | null
          plan_id: string
          proof_path: string | null
          reference_number: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sender_name: string | null
          sender_number: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          card_id: string
          created_at?: string
          id?: string
          payment_id?: string | null
          plan_id: string
          proof_path?: string | null
          reference_number: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender_name?: string | null
          sender_number: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount?: number
          card_id?: string
          created_at?: string
          id?: string
          payment_id?: string | null
          plan_id?: string
          proof_path?: string | null
          reference_number?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender_name?: string | null
          sender_number?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gcash_payment_submissions_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gcash_payment_submissions_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gcash_payment_submissions_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gcash_payment_submissions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "card_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gcash_payment_submissions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "card_plans_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gcash_payment_submissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      global_brochure_images: {
        Row: {
          brochure_id: string | null
          caption: string | null
          company_id: string | null
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          section_id: string | null
          sort_index: number
          srp: string | null
          updated_at: string
          url: string
          url_2: string | null
        }
        ComputedFields: never
        Insert: {
          brochure_id?: string | null
          caption?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          section_id?: string | null
          sort_index?: number
          srp?: string | null
          updated_at?: string
          url: string
          url_2?: string | null
        }
        Update: {
          brochure_id?: string | null
          caption?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          section_id?: string | null
          sort_index?: number
          srp?: string | null
          updated_at?: string
          url?: string
          url_2?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "global_brochure_images_brochure_id_fkey"
            columns: ["brochure_id"]
            isOneToOne: false
            referencedRelation: "global_brochures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "global_brochure_images_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "global_brochure_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      global_brochure_sections: {
        Row: {
          body: string | null
          brochure_id: string
          created_at: string
          heading: string
          id: string
          sort_index: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          brochure_id: string
          created_at?: string
          heading?: string
          id?: string
          sort_index?: number
          updated_at?: string
        }
        Update: {
          body?: string | null
          brochure_id?: string
          created_at?: string
          heading?: string
          id?: string
          sort_index?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "global_brochure_sections_brochure_id_fkey"
            columns: ["brochure_id"]
            isOneToOne: false
            referencedRelation: "global_brochures"
            referencedColumns: ["id"]
          },
        ]
      }
      global_brochures: {
        Row: {
          company_id: string | null
          created_at: string
          created_by: string | null
          id: string
          intro: string | null
          is_active: boolean
          page_shape: string
          sort_index: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          intro?: string | null
          is_active?: boolean
          page_shape?: string
          sort_index?: number
          title?: string
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          intro?: string | null
          is_active?: boolean
          page_shape?: string
          sort_index?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      global_cover_photos: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          sort_index: number
          title: string | null
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          sort_index?: number
          title?: string | null
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          sort_index?: number
          title?: string | null
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      global_package_images: {
        Row: {
          caption: string | null
          company_id: string | null
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          sort_index: number
          srp: string | null
          updated_at: string
          url: string
          url_2: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          sort_index?: number
          srp?: string | null
          updated_at?: string
          url: string
          url_2?: string | null
        }
        Update: {
          caption?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          sort_index?: number
          srp?: string | null
          updated_at?: string
          url?: string
          url_2?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "global_package_images_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      global_product_images: {
        Row: {
          caption: string | null
          company_id: string | null
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          sort_index: number
          srp: string | null
          updated_at: string
          url: string
          url_2: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          sort_index?: number
          srp?: string | null
          updated_at?: string
          url: string
          url_2?: string | null
        }
        Update: {
          caption?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          sort_index?: number
          srp?: string | null
          updated_at?: string
          url?: string
          url_2?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "global_product_images_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      global_testimony_images: {
        Row: {
          caption: string | null
          company_id: string | null
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          sort_index: number
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          sort_index?: number
          updated_at?: string
          url: string
        }
        Update: {
          caption?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          sort_index?: number
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "global_testimony_images_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      global_videos: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          sort_index: number
          title: string | null
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          sort_index?: number
          title?: string | null
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          sort_index?: number
          title?: string | null
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      "IAM Files": {
        Row: {
          "Check Match": string | null
          company_id: string | null
          Description: string | null
          details_heading: string | null
          details_rows: NonNullable<Json>
          "Drive Link Download": string | null
          "Drive Link share": string | null
          "File Name": string | null
          "Folder Name": string | null
          "Give Me 5": string | null
          id: number
          Images: string | null
          Infinity: string | null
          "Just 4 You": string | null
          "Package Points (SMC)": string | null
          "Price (DP)": string | null
          "Price (SRP)": string | null
          RQV: string | null
          "Unilevel Points": number | null
          "View Video URL": string | null
          "Wholesale Package Commission": string | null
        }
        ComputedFields: never
        Insert: {
          "Check Match"?: string | null
          company_id?: string | null
          Description?: string | null
          details_heading?: string | null
          details_rows?: NonNullable<Json>
          "Drive Link Download"?: string | null
          "Drive Link share"?: string | null
          "File Name"?: string | null
          "Folder Name"?: string | null
          "Give Me 5"?: string | null
          id: number
          Images?: string | null
          Infinity?: string | null
          "Just 4 You"?: string | null
          "Package Points (SMC)"?: string | null
          "Price (DP)"?: string | null
          "Price (SRP)"?: string | null
          RQV?: string | null
          "Unilevel Points"?: number | null
          "View Video URL"?: string | null
          "Wholesale Package Commission"?: string | null
        }
        Update: {
          "Check Match"?: string | null
          company_id?: string | null
          Description?: string | null
          details_heading?: string | null
          details_rows?: NonNullable<Json>
          "Drive Link Download"?: string | null
          "Drive Link share"?: string | null
          "File Name"?: string | null
          "Folder Name"?: string | null
          "Give Me 5"?: string | null
          id?: number
          Images?: string | null
          Infinity?: string | null
          "Just 4 You"?: string | null
          "Package Points (SMC)"?: string | null
          "Price (DP)"?: string | null
          "Price (SRP)"?: string | null
          RQV?: string | null
          "Unilevel Points"?: number | null
          "View Video URL"?: string | null
          "Wholesale Package Commission"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "IAM Files_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      iam_links: {
        Row: {
          allowed_sites: string[] | null
          caption: string | null
          category: string | null
          company_id: string | null
          created_at: string
          custom_fields: NonNullable<Json>
          icon_url: string | null
          id: string
          is_active: boolean
          link: string
          name: string
          sort_order: number | null
          updated_at: string
          visibility_level: Database["public"]["Enums"]["visibility_level"]
        }
        ComputedFields: never
        Insert: {
          allowed_sites?: string[] | null
          caption?: string | null
          category?: string | null
          company_id?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          icon_url?: string | null
          id?: string
          is_active?: boolean
          link: string
          name: string
          sort_order?: number | null
          updated_at?: string
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
        }
        Update: {
          allowed_sites?: string[] | null
          caption?: string | null
          category?: string | null
          company_id?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          icon_url?: string | null
          id?: string
          is_active?: boolean
          link?: string
          name?: string
          sort_order?: number | null
          updated_at?: string
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
        }
        Relationships: [
          {
            foreignKeyName: "iam_links_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      layout_background_photos: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          title: string | null
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          title?: string | null
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          title?: string | null
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          card_id: string | null
          created_at: string
          email: string | null
          id: string
          metadata: Json | null
          name: string
          notes: string | null
          owner_user_id: string
          phone: string | null
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          metadata?: Json | null
          name: string
          notes?: string | null
          owner_user_id: string
          phone?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          card_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          metadata?: Json | null
          name?: string
          notes?: string | null
          owner_user_id?: string
          phone?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_presentations: {
        Row: {
          created_at: string
          description: string | null
          file_path: string
          file_size: number | null
          id: string
          is_active: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          file_path: string
          file_size?: number | null
          id?: string
          is_active?: boolean
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          file_path?: string
          file_size?: number | null
          id?: string
          is_active?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      memberships: {
        Row: {
          created_at: string | null
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          organization_id: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          metadata: Json | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          metadata?: Json | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          metadata?: Json | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      organizations: {
        Row: {
          created_at: string | null
          created_by: string
          id: string
          logo_url: string | null
          name: string
          slug: string
          theme_color: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by: string
          id?: string
          logo_url?: string | null
          name: string
          slug: string
          theme_color?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string
          id?: string
          logo_url?: string | null
          name?: string
          slug?: string
          theme_color?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      otp_tokens: {
        Row: {
          attempts: number | null
          code_hash: string
          created_at: string
          expires_at: string
          id: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number | null
          code_hash: string
          created_at?: string
          expires_at: string
          id?: string
          phone: string
        }
        Update: {
          attempts?: number | null
          code_hash?: string
          created_at?: string
          expires_at?: string
          id?: string
          phone?: string
        }
        Relationships: []
      }
      payment_sessions: {
        Row: {
          amount: number
          card_id: string
          checkout_session_id: string
          checkout_url: string | null
          created_at: string
          id: string
          metadata: Json | null
          paid_at: string | null
          paymongo_payment_id: string | null
          plan_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          card_id: string
          checkout_session_id: string
          checkout_url?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          paid_at?: string | null
          paymongo_payment_id?: string | null
          plan_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          card_id?: string
          checkout_session_id?: string
          checkout_url?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          paid_at?: string | null
          paymongo_payment_id?: string | null
          plan_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_sessions_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_sessions_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_sessions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "card_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_sessions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "card_plans_public"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          card_id: string
          created_at: string
          currency: string
          evidence_url: string | null
          id: string
          payment_method: string
          plan_id: string
          provider_reference: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          card_id: string
          created_at?: string
          currency?: string
          evidence_url?: string | null
          id?: string
          payment_method: string
          plan_id: string
          provider_reference?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          card_id?: string
          created_at?: string
          currency?: string
          evidence_url?: string | null
          id?: string
          payment_method?: string
          plan_id?: string
          provider_reference?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "card_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "card_plans_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      presentations: {
        Row: {
          category: string | null
          company_id: string | null
          created_at: string
          description: string | null
          download_url: string | null
          id: string
          is_active: boolean
          presentation_url: string | null
          sort_order: number | null
          thumbnail_url: string | null
          title: string
          updated_at: string
          visibility_level: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          company_id?: string | null
          created_at?: string
          description?: string | null
          download_url?: string | null
          id?: string
          is_active?: boolean
          presentation_url?: string | null
          sort_order?: number | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          visibility_level?: string
        }
        Update: {
          category?: string | null
          company_id?: string | null
          created_at?: string
          description?: string | null
          download_url?: string | null
          id?: string
          is_active?: boolean
          presentation_url?: string | null
          sort_order?: number | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          visibility_level?: string
        }
        Relationships: [
          {
            foreignKeyName: "presentations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_provider_id: string | null
          avatar_url: string | null
          card_ex_id: string | null
          company_id: string | null
          created_at: string
          created_by: string | null
          email_verified: boolean
          facebook_url: string | null
          full_name: string | null
          has_referral_access: boolean
          iam_id: string | null
          id: string
          last_login_at: string | null
          must_change_password: boolean
          onboarding_completed_at: string | null
          payout_account_name: string | null
          payout_account_number: string | null
          payout_method: string | null
          phone: string | null
          phone_verification_date: string | null
          phone_verified: boolean | null
          referral_code: string | null
          referred_by_code: string | null
          referred_by_name: string | null
          referred_by_user_id: string | null
          signup_method: string
          status: Database["public"]["Enums"]["account_status"]
          subscription_status: string
          tool_preferences: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_provider_id?: string | null
          avatar_url?: string | null
          card_ex_id?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          email_verified?: boolean
          facebook_url?: string | null
          full_name?: string | null
          has_referral_access?: boolean
          iam_id?: string | null
          id: string
          last_login_at?: string | null
          must_change_password?: boolean
          onboarding_completed_at?: string | null
          payout_account_name?: string | null
          payout_account_number?: string | null
          payout_method?: string | null
          phone?: string | null
          phone_verification_date?: string | null
          phone_verified?: boolean | null
          referral_code?: string | null
          referred_by_code?: string | null
          referred_by_name?: string | null
          referred_by_user_id?: string | null
          signup_method?: string
          status?: Database["public"]["Enums"]["account_status"]
          subscription_status?: string
          tool_preferences?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          avatar_provider_id?: string | null
          avatar_url?: string | null
          card_ex_id?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          email_verified?: boolean
          facebook_url?: string | null
          full_name?: string | null
          has_referral_access?: boolean
          iam_id?: string | null
          id?: string
          last_login_at?: string | null
          must_change_password?: boolean
          onboarding_completed_at?: string | null
          payout_account_name?: string | null
          payout_account_number?: string | null
          payout_method?: string | null
          phone?: string | null
          phone_verification_date?: string | null
          phone_verified?: boolean | null
          referral_code?: string | null
          referred_by_code?: string | null
          referred_by_name?: string | null
          referred_by_user_id?: string | null
          signup_method?: string
          status?: Database["public"]["Enums"]["account_status"]
          subscription_status?: string
          tool_preferences?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_referred_by_user_id_fkey"
            columns: ["referred_by_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_activities: {
        Row: {
          activity_at: string
          activity_note: string | null
          activity_title: string | null
          activity_type: string
          created_at: string
          id: string
          metadata: Json | null
          outcome: string | null
          owner_user_id: string
          prospect_id: string
        }
        ComputedFields: never
        Insert: {
          activity_at?: string
          activity_note?: string | null
          activity_title?: string | null
          activity_type?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          outcome?: string | null
          owner_user_id: string
          prospect_id: string
        }
        Update: {
          activity_at?: string
          activity_note?: string | null
          activity_title?: string | null
          activity_type?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          outcome?: string | null
          owner_user_id?: string
          prospect_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_activities_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_followups: {
        Row: {
          completed_at: string | null
          completion_note: string | null
          created_at: string
          followup_type: string
          id: string
          note: string | null
          owner_user_id: string
          prospect_id: string
          scheduled_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completion_note?: string | null
          created_at?: string
          followup_type?: string
          id?: string
          note?: string | null
          owner_user_id: string
          prospect_id: string
          scheduled_at: string
          status?: string
        }
        Update: {
          completed_at?: string | null
          completion_note?: string | null
          created_at?: string
          followup_type?: string
          id?: string
          note?: string | null
          owner_user_id?: string
          prospect_id?: string
          scheduled_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_followups_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospects"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_goals: {
        Row: {
          contacts_per_day: number
          created_at: string
          followups_per_day: number
          id: string
          new_prospects_per_day: number
          presentations_per_week: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contacts_per_day?: number
          created_at?: string
          followups_per_day?: number
          id?: string
          new_prospects_per_day?: number
          presentations_per_week?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          contacts_per_day?: number
          created_at?: string
          followups_per_day?: number
          id?: string
          new_prospects_per_day?: number
          presentations_per_week?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      prospect_scripts: {
        Row: {
          category: string
          content: string
          created_at: string
          id: string
          is_default: boolean
          owner_user_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          content: string
          created_at?: string
          id?: string
          is_default?: boolean
          owner_user_id: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          id?: string
          is_default?: boolean
          owner_user_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      prospects: {
        Row: {
          archived_at: string | null
          avatar_url: string | null
          birthday: string | null
          card_id: string | null
          city: string | null
          company: string | null
          converted_at: string | null
          created_at: string
          custom_fields: Json | null
          email: string | null
          facebook_url: string | null
          first_name: string | null
          full_name: string
          id: string
          interest_level: string
          interest_type: string
          last_activity_at: string | null
          last_contacted_at: string | null
          last_name: string | null
          location: string | null
          messenger_link: string | null
          next_follow_up_at: string | null
          nickname: string | null
          notes: string | null
          occupation: string | null
          other_social_url: string | null
          owner_user_id: string
          phone: string | null
          pipeline_status: string
          priority_level: string
          product_interests: Json | null
          referral_campaign: string | null
          relationship_strength: string | null
          source_detail: string | null
          source_type: string
          sponsor_name: string | null
          tags: Json | null
          telegram: string | null
          updated_at: string
          whatsapp: string | null
          won_at: string | null
          won_notes: string | null
          won_result: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          avatar_url?: string | null
          birthday?: string | null
          card_id?: string | null
          city?: string | null
          company?: string | null
          converted_at?: string | null
          created_at?: string
          custom_fields?: Json | null
          email?: string | null
          facebook_url?: string | null
          first_name?: string | null
          full_name: string
          id?: string
          interest_level?: string
          interest_type?: string
          last_activity_at?: string | null
          last_contacted_at?: string | null
          last_name?: string | null
          location?: string | null
          messenger_link?: string | null
          next_follow_up_at?: string | null
          nickname?: string | null
          notes?: string | null
          occupation?: string | null
          other_social_url?: string | null
          owner_user_id: string
          phone?: string | null
          pipeline_status?: string
          priority_level?: string
          product_interests?: Json | null
          referral_campaign?: string | null
          relationship_strength?: string | null
          source_detail?: string | null
          source_type?: string
          sponsor_name?: string | null
          tags?: Json | null
          telegram?: string | null
          updated_at?: string
          whatsapp?: string | null
          won_at?: string | null
          won_notes?: string | null
          won_result?: string | null
        }
        Update: {
          archived_at?: string | null
          avatar_url?: string | null
          birthday?: string | null
          card_id?: string | null
          city?: string | null
          company?: string | null
          converted_at?: string | null
          created_at?: string
          custom_fields?: Json | null
          email?: string | null
          facebook_url?: string | null
          first_name?: string | null
          full_name?: string
          id?: string
          interest_level?: string
          interest_type?: string
          last_activity_at?: string | null
          last_contacted_at?: string | null
          last_name?: string | null
          location?: string | null
          messenger_link?: string | null
          next_follow_up_at?: string | null
          nickname?: string | null
          notes?: string | null
          occupation?: string | null
          other_social_url?: string | null
          owner_user_id?: string
          phone?: string | null
          pipeline_status?: string
          priority_level?: string
          product_interests?: Json | null
          referral_campaign?: string | null
          relationship_strength?: string | null
          source_detail?: string | null
          source_type?: string
          sponsor_name?: string | null
          tags?: Json | null
          telegram?: string | null
          updated_at?: string
          whatsapp?: string | null
          won_at?: string | null
          won_notes?: string | null
          won_result?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prospects_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospects_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limits: {
        Row: {
          card_id: string
          created_at: string
          event_count: number
          id: string
          ip_hash: string
          updated_at: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string
          event_count?: number
          id?: string
          ip_hash: string
          updated_at?: string
          window_start?: string
        }
        Update: {
          card_id?: string
          created_at?: string
          event_count?: number
          id?: string
          ip_hash?: string
          updated_at?: string
          window_start?: string
        }
        Relationships: []
      }
      referral_payout_batches: {
        Row: {
          created_at: string
          created_by: string | null
          csv_filename: string | null
          id: string
          notes: string | null
          status: string
          total_amount: number
          total_recipients: number
          total_referrals: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          csv_filename?: string | null
          id?: string
          notes?: string | null
          status?: string
          total_amount?: number
          total_recipients?: number
          total_referrals?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          csv_filename?: string | null
          id?: string
          notes?: string | null
          status?: string
          total_amount?: number
          total_recipients?: number
          total_referrals?: number
        }
        Relationships: []
      }
      referrals: {
        Row: {
          commission_amount: number | null
          created_at: string
          id: string
          paid_out_at: string | null
          payment_id: string | null
          payout_batch_id: string | null
          plan_id: string | null
          qualified_at: string | null
          referred_card_id: string | null
          referred_user_id: string
          referrer_user_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          commission_amount?: number | null
          created_at?: string
          id?: string
          paid_out_at?: string | null
          payment_id?: string | null
          payout_batch_id?: string | null
          plan_id?: string | null
          qualified_at?: string | null
          referred_card_id?: string | null
          referred_user_id: string
          referrer_user_id: string
          status?: string
        }
        Update: {
          commission_amount?: number | null
          created_at?: string
          id?: string
          paid_out_at?: string | null
          payment_id?: string | null
          payout_batch_id?: string | null
          plan_id?: string | null
          qualified_at?: string | null
          referred_card_id?: string | null
          referred_user_id?: string
          referrer_user_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "card_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "card_plans_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referred_card_id_fkey"
            columns: ["referred_card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referred_card_id_fkey"
            columns: ["referred_card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referred_user_id_fkey"
            columns: ["referred_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referrer_user_id_fkey"
            columns: ["referrer_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      resource_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          resource_id: string
          resource_type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          resource_id: string
          resource_type: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          resource_id?: string
          resource_type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      resource_favorites: {
        Row: {
          created_at: string
          id: string
          resource_id: string
          resource_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          resource_id: string
          resource_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          resource_id?: string
          resource_type?: string
          user_id?: string
        }
        Relationships: []
      }
      resource_folders: {
        Row: {
          created_at: string
          folder_name: string
          id: string
          images: string | null
          is_active: boolean
          updated_at: string
          visibility_level: Database["public"]["Enums"]["visibility_level"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          folder_name: string
          id?: string
          images?: string | null
          is_active?: boolean
          updated_at?: string
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
        }
        Update: {
          created_at?: string
          folder_name?: string
          id?: string
          images?: string | null
          is_active?: boolean
          updated_at?: string
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
        }
        Relationships: []
      }
      resource_user_roles: {
        Row: {
          assigned_sites: string[] | null
          created_at: string
          id: string
          role: Database["public"]["Enums"]["resource_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_sites?: string[] | null
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["resource_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_sites?: string[] | null
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["resource_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      share_links: {
        Row: {
          card_id: string
          code: string
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          label: string | null
        }
        ComputedFields: never
        Insert: {
          card_id: string
          code: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          label?: string | null
        }
        Update: {
          card_id?: string
          code?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "share_links_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "share_links_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards_public"
            referencedColumns: ["id"]
          },
        ]
      }
      signup_attempts: {
        Row: {
          created_at: string
          email_domain: string | null
          email_hash: string | null
          id: string
          ip_hash: string | null
          outcome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_domain?: string | null
          email_hash?: string | null
          id?: string
          ip_hash?: string | null
          outcome: string
        }
        Update: {
          created_at?: string
          email_domain?: string | null
          email_hash?: string | null
          id?: string
          ip_hash?: string | null
          outcome?: string
        }
        Relationships: []
      }
      sites: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          sites: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          sites: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          sites?: string
          updated_at?: string
        }
        Relationships: []
      }
      superadmin_audit_log: {
        Row: {
          action: string
          actor_user_id: string
          created_at: string
          details: Json | null
          id: string
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id: string
          created_at?: string
          details?: Json | null
          id?: string
          target_user_id?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          target_user_id?: string | null
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      tools: {
        Row: {
          category: string
          company_id: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          title: string
          tool_url: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          title: string
          tool_url: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          category?: string
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          title?: string
          tool_url?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "tools_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      tools_orb_settings: {
        Row: {
          company_id: string | null
          enabled: boolean
          id: string
          items: NonNullable<Json>
          orb_image_url: string | null
          orb_label: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          enabled?: boolean
          id?: string
          items?: NonNullable<Json>
          orb_image_url?: string | null
          orb_label?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          enabled?: boolean
          id?: string
          items?: NonNullable<Json>
          orb_image_url?: string | null
          orb_label?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tools_orb_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      training_folders: {
        Row: {
          company_id: string | null
          created_at: string
          folder_name: string
          id: string
          images: string | null
          is_active: boolean
          updated_at: string
          visibility_level: Database["public"]["Enums"]["visibility_level"]
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          folder_name: string
          id?: string
          images?: string | null
          is_active?: boolean
          updated_at?: string
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
        }
        Update: {
          company_id?: string | null
          created_at?: string
          folder_name?: string
          id?: string
          images?: string | null
          is_active?: boolean
          updated_at?: string
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
        }
        Relationships: [
          {
            foreignKeyName: "training_folders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      training_items: {
        Row: {
          category: string | null
          company_id: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          sort_order: number | null
          source_type: string | null
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string | null
          visibility_level: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          sort_order?: number | null
          source_type?: string | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url?: string | null
          visibility_level?: string
        }
        Update: {
          category?: string | null
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          sort_order?: number | null
          source_type?: string | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
          visibility_level?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      trusted_devices: {
        Row: {
          approved_at: string
          created_at: string
          device_fingerprint_hash: string
          device_label: string | null
          expires_at: string | null
          id: string
          ip_hash: string | null
          last_seen_at: string
          revoked_at: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string
          created_at?: string
          device_fingerprint_hash: string
          device_label?: string | null
          expires_at?: string | null
          id?: string
          ip_hash?: string | null
          last_seen_at?: string
          revoked_at?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          approved_at?: string
          created_at?: string
          device_fingerprint_hash?: string
          device_label?: string | null
          expires_at?: string | null
          id?: string
          ip_hash?: string | null
          last_seen_at?: string
          revoked_at?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_orb_overrides: {
        Row: {
          created_at: string
          id: string
          items: NonNullable<Json>
          orb_image_url: string | null
          orb_label: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          orb_image_url?: string | null
          orb_label?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          orb_image_url?: string | null
          orb_label?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          granted_at: string | null
          granted_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      Videos: {
        Row: {
          Author: string | null
          company_id: string | null
          Description: string | null
          "Drive Link": string | null
          "Drive Link Share": string | null
          "Duration (minutes)": number | null
          "Folder Name": string | null
          ID: number
          "Thumbnail Image": string | null
          Title: string | null
          "Video File URL": string | null
        }
        ComputedFields: never
        Insert: {
          Author?: string | null
          company_id?: string | null
          Description?: string | null
          "Drive Link"?: string | null
          "Drive Link Share"?: string | null
          "Duration (minutes)"?: number | null
          "Folder Name"?: string | null
          ID: number
          "Thumbnail Image"?: string | null
          Title?: string | null
          "Video File URL"?: string | null
        }
        Update: {
          Author?: string | null
          company_id?: string | null
          Description?: string | null
          "Drive Link"?: string | null
          "Drive Link Share"?: string | null
          "Duration (minutes)"?: number | null
          "Folder Name"?: string | null
          ID?: number
          "Thumbnail Image"?: string | null
          Title?: string | null
          "Video File URL"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "Videos_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ways_13: {
        Row: {
          allowed_sites: string[] | null
          company_id: string | null
          content: string
          created_at: string
          id: string
          is_active: boolean
          updated_at: string
          visibility_level: Database["public"]["Enums"]["visibility_level"]
        }
        ComputedFields: never
        Insert: {
          allowed_sites?: string[] | null
          company_id?: string | null
          content: string
          created_at?: string
          id?: string
          is_active?: boolean
          updated_at?: string
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
        }
        Update: {
          allowed_sites?: string[] | null
          company_id?: string | null
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean
          updated_at?: string
          visibility_level?: Database["public"]["Enums"]["visibility_level"]
        }
        Relationships: [
          {
            foreignKeyName: "ways_13_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      card_plans_public: {
        Row: {
          code: string | null
          created_at: string | null
          description: string | null
          has_reseller_access: boolean | null
          id: string | null
          is_active: boolean | null
          name: string | null
          referral_eligible: boolean | null
          retail_price: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string | null
          description?: string | null
          has_reseller_access?: boolean | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          referral_eligible?: boolean | null
          retail_price?: number | null
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          description?: string | null
          has_reseller_access?: boolean | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          referral_eligible?: boolean | null
          retail_price?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      cards_public: {
        Row: {
          ad_banner: Json | null
          avatar_url: string | null
          bio: string | null
          brochure_images: Json | null
          card_type: string | null
          carousel_enabled: boolean | null
          carousel_settings: Json | null
          chatbot_name: string | null
          company: string | null
          cover_url: string | null
          created_at: string | null
          custom_slug: string | null
          email: string | null
          first_name: string | null
          full_name: string | null
          id: string | null
          image_carousels: Json | null
          is_published: boolean | null
          last_name: string | null
          location: string | null
          logo_url: string | null
          middle_name: string | null
          organization_id: string | null
          owner_name: string | null
          package_images: Json | null
          phone: string | null
          prefix: string | null
          product_images: Json | null
          public_url: string | null
          published_at: string | null
          qr_code_url: string | null
          share_url: string | null
          show_daily_quote: boolean | null
          showcase_display_mode: string | null
          slug: string | null
          social_links: Json | null
          suffix: string | null
          testimony_images: Json | null
          theme: Json | null
          title: string | null
          updated_at: string | null
          user_id: string | null
          vcard_url: string | null
          video_items: Json | null
          wallet_pass_url: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          ad_banner?: Json | null
          avatar_url?: string | null
          bio?: string | null
          brochure_images?: Json | null
          card_type?: string | null
          carousel_enabled?: boolean | null
          carousel_settings?: Json | null
          chatbot_name?: string | null
          company?: string | null
          cover_url?: string | null
          created_at?: string | null
          custom_slug?: string | null
          email?: string | null
          first_name?: string | null
          full_name?: string | null
          id?: string | null
          image_carousels?: Json | null
          is_published?: boolean | null
          last_name?: string | null
          location?: string | null
          logo_url?: string | null
          middle_name?: string | null
          organization_id?: string | null
          owner_name?: string | null
          package_images?: Json | null
          phone?: string | null
          prefix?: string | null
          product_images?: Json | null
          public_url?: string | null
          published_at?: string | null
          qr_code_url?: string | null
          share_url?: string | null
          show_daily_quote?: boolean | null
          showcase_display_mode?: string | null
          slug?: string | null
          social_links?: Json | null
          suffix?: string | null
          testimony_images?: Json | null
          theme?: Json | null
          title?: string | null
          updated_at?: string | null
          user_id?: string | null
          vcard_url?: string | null
          video_items?: Json | null
          wallet_pass_url?: string | null
          website?: string | null
        }
        Update: {
          ad_banner?: Json | null
          avatar_url?: string | null
          bio?: string | null
          brochure_images?: Json | null
          card_type?: string | null
          carousel_enabled?: boolean | null
          carousel_settings?: Json | null
          chatbot_name?: string | null
          company?: string | null
          cover_url?: string | null
          created_at?: string | null
          custom_slug?: string | null
          email?: string | null
          first_name?: string | null
          full_name?: string | null
          id?: string | null
          image_carousels?: Json | null
          is_published?: boolean | null
          last_name?: string | null
          location?: string | null
          logo_url?: string | null
          middle_name?: string | null
          organization_id?: string | null
          owner_name?: string | null
          package_images?: Json | null
          phone?: string | null
          prefix?: string | null
          product_images?: Json | null
          public_url?: string | null
          published_at?: string | null
          qr_code_url?: string | null
          share_url?: string | null
          show_daily_quote?: boolean | null
          showcase_display_mode?: string | null
          slug?: string | null
          social_links?: Json | null
          suffix?: string | null
          testimony_images?: Json | null
          theme?: Json | null
          title?: string | null
          updated_at?: string | null
          user_id?: string | null
          vcard_url?: string | null
          video_items?: Json | null
          wallet_pass_url?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      activate_referral_access: {
        Args: { p_plan_id: string; p_user_id: string }
        Returns: undefined
      }
      apply_owned_card_layout:
        | { Args: { p_template_id: string }; Returns: number }
        | {
            Args: {
              p_card_id?: string
              p_keep_cover: boolean
              p_template_id: string
            }
            Returns: number
          }
      assemble_display_name: {
        Args: {
          p_first_name: string
          p_last_name: string
          p_middle_name: string
          p_prefix: string
          p_suffix: string
        }
        Returns: string
      }
      can_publish: { Args: { _user_id: string }; Returns: boolean }
      can_view_resource: {
        Args: {
          p_allowed_sites?: string[]
          p_user_id: string
          p_visibility: Database["public"]["Enums"]["visibility_level"]
        }
        Returns: boolean
      }
      card_layout_design_json: { Args: { p: Json }; Returns: Json }
      claim_free_access_emails: {
        Args: Record<PropertyKey, never>
        Returns: {
          card_id: string
          ends_at: string
          kind: string
          user_id: string
        }[]
      }
      cleanup_old_rate_limits: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_old_signup_attempts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      create_referral_payout_batch: {
        Args: { p_min_amount?: number }
        Returns: {
          batch_id: string
          payout_account_name: string
          payout_account_number: string
          payout_method: string
          referral_count: number
          referral_ids: string[]
          referrer_name: string
          referrer_user_id: string
          total_amount: number
        }[]
      }
      current_user_company_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      default_company_id: { Args: Record<PropertyKey, never>; Returns: string }
      ensure_user_referral_code: {
        Args: { p_user_id: string }
        Returns: string
      }
      expire_free_access_cards: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      expire_stale_approval_requests: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      generate_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_account_status: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["account_status"]
      }
      get_booked_appointment_slots: {
        Args: { p_card_id: string; p_date: string }
        Returns: {
          appointment_time: string
        }[]
      }
      get_card_pause_state: { Args: { p_slug: string }; Returns: boolean }
      get_card_referral_stats: {
        Args: { p_card_id: string }
        Returns: {
          paid_out_amount: number
          paid_out_count: number
        }[]
      }
      get_free_access_lock: {
        Args: Record<PropertyKey, never>
        Returns: {
          card_id: string
          ended_at: string
          locked: boolean
        }[]
      }
      get_referral_code_for_user: {
        Args: { p_user_id: string }
        Returns: string
      }
      get_resource_role: {
        Args: { p_user_id: string }
        Returns: Database["public"]["Enums"]["resource_role"]
      }
      get_share_link_by_code: {
        Args: { p_code: string }
        Returns: {
          card_id: string
          is_active: boolean
        }[]
      }
      get_user_referral_stats: {
        Args: { p_user_id: string }
        Returns: {
          paid_out_amount: number
          paid_out_count: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_analytics_daily: {
        Args: {
          p_card_id: string
          p_day: string
          p_ip_hash: string
          p_kind: string
        }
        Returns: undefined
      }
      is_card_published: { Args: { _card_id: string }; Returns: boolean }
      is_device_trusted: {
        Args: { _fingerprint_hash: string; _user_id: string }
        Returns: boolean
      }
      is_kharl_super_admin: { Args: { _user_id: string }; Returns: boolean }
      is_org_admin: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      is_paid_member: { Args: { _user_id: string }; Returns: boolean }
      is_permanent_super_admin: { Args: { _user_id: string }; Returns: boolean }
      is_resource_admin: { Args: { p_user_id: string }; Returns: boolean }
      is_resource_super_admin: { Args: { p_user_id: string }; Returns: boolean }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      list_referral_payout_batches: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          created_by: string
          created_by_name: string
          id: string
          notes: string
          status: string
          total_amount: number
          total_recipients: number
          total_referrals: number
        }[]
      }
      merge_layout_image_carousels: {
        Args: { p_existing: Json; p_incoming: Json; p_keep_cover: boolean }
        Returns: Json
      }
      process_card_payment: {
        Args: {
          p_amount: number
          p_card_id: string
          p_evidence_url?: string
          p_is_admin_override?: boolean
          p_payment_method: string
          p_plan_id: string
          p_provider_reference?: string
          p_user_id: string
        }
        Returns: string
      }
      qa_history_person_name: { Args: { _user_id: string }; Returns: string }
      qualify_pending_referrals: {
        Args: Record<PropertyKey, never>
        Returns: {
          commission_amount: number
          referral_id: string
          referred_user_name: string
          referrer_name: string
          referrer_user_id: string
        }[]
      }
      release_free_access_email: {
        Args: { _kind: string; _user_id: string }
        Returns: undefined
      }
      resolve_layout_theme_background: {
        Args: { p_layout: Json }
        Returns: Json
      }
      review_gcash_payment: {
        Args: { _approve: boolean; _note?: string; _submission_id: string }
        Returns: string
      }
      save_card_layout_backups: {
        Args: { p_card_ids: string[]; p_layout_name: string }
        Returns: number
      }
      save_owned_card_branding: {
        Args: {
          p_card_id: string
          p_description: string
          p_scope?: string
          p_subtitle: string
          p_title: string
        }
        Returns: {
          ad_banner: Json | null
          avatar_url: string | null
          bio: string | null
          brochure_images: NonNullable<Json>
          card_type: string | null
          carousel_enabled: boolean
          carousel_settings: Json | null
          chatbot_name: string | null
          company: string | null
          company_id: string | null
          cover_url: string | null
          created_at: string
          custom_slug: string | null
          design_version: number
          disc_result: Json | null
          email: string | null
          first_name: string | null
          full_name: string
          id: string
          image_carousels: Json | null
          is_paid: boolean
          is_published: boolean | null
          is_template: boolean
          last_design_patch_id: string | null
          last_name: string | null
          linked_template_id: string | null
          location: string | null
          logo_url: string | null
          love_language_result: Json | null
          middle_name: string | null
          mindset_result: Json | null
          organization_id: string | null
          owner_name: string | null
          owner_referral_code: string | null
          package_images: NonNullable<Json>
          paid_at: string | null
          paid_overridden_by_admin: boolean
          phone: string | null
          plan_id: string | null
          prefix: string | null
          product_images: Json | null
          products_carousel_url: string | null
          products_carousel_url_digits: string | null
          public_url: string | null
          published_at: string | null
          qr_code_url: string | null
          referred_by_code: string | null
          referred_by_name: string | null
          referred_by_user_id: string | null
          share_url: string | null
          show_daily_quote: boolean
          show_referral_earnings: boolean
          showcase_display_mode: string
          slug: string
          social_links: Json | null
          suffix: string | null
          testimony_images: NonNullable<Json>
          theme: Json | null
          title: string | null
          trial_ends_at: string | null
          unique_views: number | null
          updated_at: string
          user_id: string
          vcard_url: string | null
          video_items: NonNullable<Json>
          views_count: number | null
          wallet_pass_url: string | null
          website: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "cards"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      undo_card_layout: {
        Args: { p_card_id: string }
        Returns: {
          ad_banner: Json | null
          avatar_url: string | null
          bio: string | null
          brochure_images: NonNullable<Json>
          card_type: string | null
          carousel_enabled: boolean
          carousel_settings: Json | null
          chatbot_name: string | null
          company: string | null
          company_id: string | null
          cover_url: string | null
          created_at: string
          custom_slug: string | null
          design_version: number
          disc_result: Json | null
          email: string | null
          first_name: string | null
          full_name: string
          id: string
          image_carousels: Json | null
          is_paid: boolean
          is_published: boolean | null
          is_template: boolean
          last_design_patch_id: string | null
          last_name: string | null
          linked_template_id: string | null
          location: string | null
          logo_url: string | null
          love_language_result: Json | null
          middle_name: string | null
          mindset_result: Json | null
          organization_id: string | null
          owner_name: string | null
          owner_referral_code: string | null
          package_images: NonNullable<Json>
          paid_at: string | null
          paid_overridden_by_admin: boolean
          phone: string | null
          plan_id: string | null
          prefix: string | null
          product_images: Json | null
          products_carousel_url: string | null
          products_carousel_url_digits: string | null
          public_url: string | null
          published_at: string | null
          qr_code_url: string | null
          referred_by_code: string | null
          referred_by_name: string | null
          referred_by_user_id: string | null
          share_url: string | null
          show_daily_quote: boolean
          show_referral_earnings: boolean
          showcase_display_mode: string
          slug: string
          social_links: Json | null
          suffix: string | null
          testimony_images: NonNullable<Json>
          theme: Json | null
          title: string | null
          trial_ends_at: string | null
          unique_views: number | null
          updated_at: string
          user_id: string
          vcard_url: string | null
          video_items: NonNullable<Json>
          views_count: number | null
          wallet_pass_url: string | null
          website: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "cards"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      update_owned_card_layout: {
        Args: {
          p_layout_data: Json
          p_source_card_id: string
          p_template_id: string
        }
        Returns: number
      }
    }
    Enums: {
      account_status:
        | "active"
        | "inactive"
        | "suspended"
        | "pending_verification"
      app_role: "owner" | "admin" | "member" | "moderator" | "super_admin"
      event_kind:
        | "view"
        | "qr_scan"
        | "vcard_download"
        | "cta_click"
        | "unique_view"
      link_kind:
        | "phone"
        | "sms"
        | "email"
        | "url"
        | "whatsapp"
        | "messenger"
        | "telegram"
        | "viber"
        | "facebook"
        | "instagram"
        | "tiktok"
        | "x"
        | "youtube"
        | "linkedin"
        | "custom"
      resource_role: "member" | "leader" | "admin" | "super_admin"
      visibility_level:
        | "public_members"
        | "leaders_only"
        | "admins_only"
        | "super_admin_only"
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
      account_status: [
        "active",
        "inactive",
        "suspended",
        "pending_verification",
      ],
      app_role: ["owner", "admin", "member", "moderator", "super_admin"],
      event_kind: [
        "view",
        "qr_scan",
        "vcard_download",
        "cta_click",
        "unique_view",
      ],
      link_kind: [
        "phone",
        "sms",
        "email",
        "url",
        "whatsapp",
        "messenger",
        "telegram",
        "viber",
        "facebook",
        "instagram",
        "tiktok",
        "x",
        "youtube",
        "linkedin",
        "custom",
      ],
      resource_role: ["member", "leader", "admin", "super_admin"],
      visibility_level: [
        "public_members",
        "leaders_only",
        "admins_only",
        "super_admin_only",
      ],
    },
  },
} as const
