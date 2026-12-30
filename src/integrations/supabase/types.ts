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
      account_subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          environment: string
          id: string
          paddle_customer_id: string | null
          paddle_subscription_id: string | null
          price_id: string
          product_id: string | null
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          environment: string
          id?: string
          paddle_customer_id?: string | null
          paddle_subscription_id?: string | null
          price_id: string
          product_id?: string | null
          status: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          environment?: string
          id?: string
          paddle_customer_id?: string | null
          paddle_subscription_id?: string | null
          price_id?: string
          product_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_venue_records: {
        Row: {
          needs_review: boolean
          notes: string
          restaurant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          needs_review?: boolean
          notes?: string
          restaurant_id: string
          updated_at?: string
        }
        Update: {
          needs_review?: boolean
          notes?: string
          restaurant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_venue_records_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: true
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_events: {
        Row: {
          category_id: string | null
          created_at: string
          dish_id: string | null
          event_type: string
          id: number
          lang: string | null
          query: string | null
          restaurant_id: string
          session_id: string | null
          source: string | null
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          dish_id?: string | null
          event_type: string
          id?: never
          lang?: string | null
          query?: string | null
          restaurant_id: string
          session_id?: string | null
          source?: string | null
        }
        Update: {
          category_id?: string | null
          created_at?: string
          dish_id?: string | null
          event_type?: string
          id?: never
          lang?: string | null
          query?: string | null
          restaurant_id?: string
          session_id?: string | null
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analytics_events_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      announcement_reads: {
        Row: {
          announcement_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          announcement_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_reads_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          body: string | null
          created_at: string
          created_by: string | null
          id: string
          restaurant_ids: string[]
          subtitle: string | null
          target_all: boolean
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          restaurant_ids?: string[]
          subtitle?: string | null
          target_all?: boolean
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          restaurant_ids?: string[]
          subtitle?: string | null
          target_all?: boolean
          title?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: number
          restaurant_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          restaurant_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          restaurant_id?: string | null
        }
        Relationships: []
      }
      billing_accounts: {
        Row: {
          checkout_expires_at: string | null
          checkout_session_id: string | null
          environment: string
          stripe_customer_id: string | null
          trial_ends_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checkout_expires_at?: string | null
          checkout_session_id?: string | null
          environment: string
          stripe_customer_id?: string | null
          trial_ends_at?: string | null
          user_id: string
        }
        Update: {
          checkout_expires_at?: string | null
          checkout_session_id?: string | null
          environment?: string
          stripe_customer_id?: string | null
          trial_ends_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      calendar_events: {
        Row: {
          all_day: boolean
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          note: string | null
          restaurant_id: string
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          note?: string | null
          restaurant_id: string
          starts_at: string
          title: string
        }
        Update: {
          all_day?: boolean
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          note?: string | null
          restaurant_id?: string
          starts_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          id: string
          menu_id: string
          name: string
          name_i18n: NonNullable<Json>
          position: number
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          menu_id: string
          name: string
          name_i18n?: NonNullable<Json>
          position?: number
          restaurant_id: string
        }
        Update: {
          created_at?: string
          id?: string
          menu_id?: string
          name?: string
          name_i18n?: NonNullable<Json>
          position?: number
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_menu_id_fkey"
            columns: ["menu_id"]
            isOneToOne: false
            referencedRelation: "menus"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categories_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          read: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          read?: boolean
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          read?: boolean
        }
        Relationships: []
      }
      daily_dish_days: {
        Row: {
          created_at: string
          day: string
          dish_id: string
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          dish_id: string
          restaurant_id: string
        }
        Update: {
          created_at?: string
          day?: string
          dish_id?: string
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_dish_days_dish_id_fkey"
            columns: ["dish_id"]
            isOneToOne: false
            referencedRelation: "dishes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_dish_days_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      dining_tables: {
        Row: {
          active: boolean
          color: string | null
          combinable: boolean
          created_at: string
          h: number
          id: string
          label: string
          live_status: string
          max_seats: number
          min_seats: number
          online: boolean
          position: number
          restaurant_id: string
          rotation: number
          seats: number
          shape: string
          w: number
          x: number
          y: number
          zone_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          color?: string | null
          combinable?: boolean
          created_at?: string
          h?: number
          id?: string
          label: string
          live_status?: string
          max_seats?: number
          min_seats?: number
          online?: boolean
          position?: number
          restaurant_id: string
          rotation?: number
          seats?: number
          shape?: string
          w?: number
          x?: number
          y?: number
          zone_id?: string | null
        }
        Update: {
          active?: boolean
          color?: string | null
          combinable?: boolean
          created_at?: string
          h?: number
          id?: string
          label?: string
          live_status?: string
          max_seats?: number
          min_seats?: number
          online?: boolean
          position?: number
          restaurant_id?: string
          rotation?: number
          seats?: number
          shape?: string
          w?: number
          x?: number
          y?: number
          zone_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dining_tables_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dining_tables_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "zones"
            referencedColumns: ["id"]
          },
        ]
      }
      dish_ratings: {
        Row: {
          created_at: string
          dish_id: string
          id: string
          restaurant_id: string
          session_id: string
          stars: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dish_id: string
          id?: string
          restaurant_id: string
          session_id: string
          stars: number
        }
        Update: {
          created_at?: string
          dish_id?: string
          id?: string
          restaurant_id?: string
          session_id?: string
          stars?: number
        }
        Relationships: [
          {
            foreignKeyName: "dish_ratings_dish_id_fkey"
            columns: ["dish_id"]
            isOneToOne: false
            referencedRelation: "dishes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dish_ratings_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      dishes: {
        Row: {
          allergens: string[]
          allergens_verified: boolean
          archived: boolean
          available: boolean
          calories: number | null
          category_id: string | null
          combo: Json | null
          created_at: string
          description: string | null
          description_i18n: NonNullable<Json>
          dietary: string[]
          featured: boolean
          gallery: string[]
          id: string
          image_url: string | null
          ingredients: string | null
          ingredients_i18n: NonNullable<Json>
          long_description: string | null
          long_description_i18n: NonNullable<Json>
          modifiers: NonNullable<Json>
          name: string
          name_i18n: NonNullable<Json>
          position: number
          prep_minutes: number | null
          price: number
          promo_price: number | null
          restaurant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allergens?: string[]
          allergens_verified?: boolean
          archived?: boolean
          available?: boolean
          calories?: number | null
          category_id?: string | null
          combo?: Json | null
          created_at?: string
          description?: string | null
          description_i18n?: NonNullable<Json>
          dietary?: string[]
          featured?: boolean
          gallery?: string[]
          id?: string
          image_url?: string | null
          ingredients?: string | null
          ingredients_i18n?: NonNullable<Json>
          long_description?: string | null
          long_description_i18n?: NonNullable<Json>
          modifiers?: NonNullable<Json>
          name: string
          name_i18n?: NonNullable<Json>
          position?: number
          prep_minutes?: number | null
          price?: number
          promo_price?: number | null
          restaurant_id: string
          updated_at?: string
        }
        Update: {
          allergens?: string[]
          allergens_verified?: boolean
          archived?: boolean
          available?: boolean
          calories?: number | null
          category_id?: string | null
          combo?: Json | null
          created_at?: string
          description?: string | null
          description_i18n?: NonNullable<Json>
          dietary?: string[]
          featured?: boolean
          gallery?: string[]
          id?: string
          image_url?: string | null
          ingredients?: string | null
          ingredients_i18n?: NonNullable<Json>
          long_description?: string | null
          long_description_i18n?: NonNullable<Json>
          modifiers?: NonNullable<Json>
          name?: string
          name_i18n?: NonNullable<Json>
          position?: number
          prep_minutes?: number | null
          price?: number
          promo_price?: number | null
          restaurant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dishes_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dishes_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          address: string | null
          created_at: string
          id: string
          name: string
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          id?: string
          name: string
          restaurant_id: string
        }
        Update: {
          address?: string | null
          created_at?: string
          id?: string
          name?: string
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "locations_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      manual_unit_entries: {
        Row: {
          created_at: string
          created_by: string | null
          dish_id: string
          id: string
          qty: number
          restaurant_id: string
          sold_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          dish_id: string
          id?: string
          qty: number
          restaurant_id: string
          sold_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dish_id?: string
          id?: string
          qty?: number
          restaurant_id?: string
          sold_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "manual_unit_entries_dish_id_fkey"
            columns: ["dish_id"]
            isOneToOne: false
            referencedRelation: "dishes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manual_unit_entries_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      menus: {
        Row: {
          created_at: string
          id: string
          kind: string
          name: string
          name_i18n: NonNullable<Json>
          position: number
          published: boolean
          restaurant_id: string
          schedule_days: number[]
          schedule_end: string | null
          schedule_start: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          name: string
          name_i18n?: NonNullable<Json>
          position?: number
          published?: boolean
          restaurant_id: string
          schedule_days?: number[]
          schedule_end?: string | null
          schedule_start?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          name?: string
          name_i18n?: NonNullable<Json>
          position?: number
          published?: boolean
          restaurant_id?: string
          schedule_days?: number[]
          schedule_end?: string | null
          schedule_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "menus_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      modifier_templates: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          name: string
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          name: string
          restaurant_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          name?: string
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "modifier_templates_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_prices: {
        Row: {
          cents: number
          price_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cents: number
          price_id: string
          updated_at?: string
        }
        Update: {
          cents?: number
          price_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          currency: string
          demo_trial_days: number
          grace_days: number
          id: number
          monthly_price_cents: number
          overview_layout: Json | null
          trial_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          currency?: string
          demo_trial_days?: number
          grace_days?: number
          id?: number
          monthly_price_cents?: number
          overview_layout?: Json | null
          trial_days?: number
          updated_at?: string
        }
        Update: {
          currency?: string
          demo_trial_days?: number
          grace_days?: number
          id?: number
          monthly_price_cents?: number
          overview_layout?: Json | null
          trial_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          preferred_lang: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          preferred_lang?: string
          username?: string | null
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          preferred_lang?: string
          username?: string | null
        }
        Relationships: []
      }
      recommendations: {
        Row: {
          created_at: string
          dish_id: string
          id: string
          label: string
          label_i18n: NonNullable<Json>
          recommended_dish_id: string
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dish_id: string
          id?: string
          label?: string
          label_i18n?: NonNullable<Json>
          recommended_dish_id: string
          restaurant_id: string
        }
        Update: {
          created_at?: string
          dish_id?: string
          id?: string
          label?: string
          label_i18n?: NonNullable<Json>
          recommended_dish_id?: string
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recommendations_dish_id_fkey"
            columns: ["dish_id"]
            isOneToOne: false
            referencedRelation: "dishes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendations_recommended_dish_id_fkey"
            columns: ["recommended_dish_id"]
            isOneToOne: false
            referencedRelation: "dishes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendations_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          created_at: string
          email: string | null
          ends_at: string
          id: string
          name: string
          notes: string | null
          party: number
          phone: string | null
          restaurant_id: string
          source: string
          starts_at: string
          status: string
          table_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          ends_at: string
          id?: string
          name: string
          notes?: string | null
          party: number
          phone?: string | null
          restaurant_id: string
          source?: string
          starts_at: string
          status?: string
          table_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          ends_at?: string
          id?: string
          name?: string
          notes?: string | null
          party?: number
          phone?: string | null
          restaurant_id?: string
          source?: string
          starts_at?: string
          status?: string
          table_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservations_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "dining_tables"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_devices: {
        Row: {
          all_working: boolean
          devices_count: number
          restaurant_id: string
          submitted_at: string | null
          submitted_tables: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          all_working?: boolean
          devices_count?: number
          restaurant_id: string
          submitted_at?: string | null
          submitted_tables?: number | null
          updated_at?: string
        }
        Update: {
          all_working?: boolean
          devices_count?: number
          restaurant_id?: string
          submitted_at?: string | null
          submitted_tables?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_devices_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: true
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_members: {
        Row: {
          created_at: string
          id: string
          permissions: NonNullable<Json>
          restaurant_id: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          permissions?: NonNullable<Json>
          restaurant_id: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          permissions?: NonNullable<Json>
          restaurant_id?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_members_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          accent_color: string
          address: string | null
          background_color: string
          booking_close: string
          booking_design: NonNullable<Json>
          booking_enabled: boolean
          booking_open: string
          booking_require_confirmation: boolean
          booking_rules: NonNullable<Json>
          booking_simple_mode: boolean
          buffer_minutes: number
          city: string | null
          closed_days: number[]
          cover_color: string | null
          cover_url: string | null
          created_at: string
          created_by: string | null
          default_lang: string
          description: string | null
          description_i18n: NonNullable<Json>
          email: string | null
          email_design: NonNullable<Json>
          font: string
          google_reviews_url: string | null
          holiday_hours: Json | null
          hours: Json | null
          id: string
          instagram_url: string | null
          is_demo: boolean
          languages: string[]
          late_tolerance_minutes: number
          logo_url: string | null
          max_days_ahead: number
          meal_minutes: number
          min_notice_minutes: number
          name: string
          opening_hours: string | null
          order_options: NonNullable<Json>
          orders_enabled: boolean
          phone: string | null
          postal_code: string | null
          primary_color: string
          published: boolean
          res_mode: string
          slug: string
          status: Database["public"]["Enums"]["restaurant_status"]
          takeaway_enabled: boolean
          template: string
          text_styles: NonNullable<Json>
          timezone: string
          trial_ends_at: string | null
          trial_started_at: string | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          accent_color?: string
          address?: string | null
          background_color?: string
          booking_close?: string
          booking_design?: NonNullable<Json>
          booking_enabled?: boolean
          booking_open?: string
          booking_require_confirmation?: boolean
          booking_rules?: NonNullable<Json>
          booking_simple_mode?: boolean
          buffer_minutes?: number
          city?: string | null
          closed_days?: number[]
          cover_color?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          default_lang?: string
          description?: string | null
          description_i18n?: NonNullable<Json>
          email?: string | null
          email_design?: NonNullable<Json>
          font?: string
          google_reviews_url?: string | null
          holiday_hours?: Json | null
          hours?: Json | null
          id?: string
          instagram_url?: string | null
          is_demo?: boolean
          languages?: string[]
          late_tolerance_minutes?: number
          logo_url?: string | null
          max_days_ahead?: number
          meal_minutes?: number
          min_notice_minutes?: number
          name: string
          opening_hours?: string | null
          order_options?: NonNullable<Json>
          orders_enabled?: boolean
          phone?: string | null
          postal_code?: string | null
          primary_color?: string
          published?: boolean
          res_mode?: string
          slug: string
          status?: Database["public"]["Enums"]["restaurant_status"]
          takeaway_enabled?: boolean
          template?: string
          text_styles?: NonNullable<Json>
          timezone?: string
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          accent_color?: string
          address?: string | null
          background_color?: string
          booking_close?: string
          booking_design?: NonNullable<Json>
          booking_enabled?: boolean
          booking_open?: string
          booking_require_confirmation?: boolean
          booking_rules?: NonNullable<Json>
          booking_simple_mode?: boolean
          buffer_minutes?: number
          city?: string | null
          closed_days?: number[]
          cover_color?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          default_lang?: string
          description?: string | null
          description_i18n?: NonNullable<Json>
          email?: string | null
          email_design?: NonNullable<Json>
          font?: string
          google_reviews_url?: string | null
          holiday_hours?: Json | null
          hours?: Json | null
          id?: string
          instagram_url?: string | null
          is_demo?: boolean
          languages?: string[]
          late_tolerance_minutes?: number
          logo_url?: string | null
          max_days_ahead?: number
          meal_minutes?: number
          min_notice_minutes?: number
          name?: string
          opening_hours?: string | null
          order_options?: NonNullable<Json>
          orders_enabled?: boolean
          phone?: string | null
          postal_code?: string | null
          primary_color?: string
          published?: boolean
          res_mode?: string
          slug?: string
          status?: Database["public"]["Enums"]["restaurant_status"]
          takeaway_enabled?: boolean
          template?: string
          text_styles?: NonNullable<Json>
          timezone?: string
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      shop_orders: {
        Row: {
          amount_cents: number
          created_at: string
          environment: string
          id: string
          product_id: string | null
          product_name: string
          quantity: number
          restaurant_id: string | null
          shipping: Json | null
          status: string
          stripe_session_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          created_at?: string
          environment: string
          id?: string
          product_id?: string | null
          product_name: string
          quantity?: number
          restaurant_id?: string | null
          shipping?: Json | null
          status?: string
          stripe_session_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          environment?: string
          id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          restaurant_id?: string | null
          shipping?: Json | null
          status?: string
          stripe_session_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "shop_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_orders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_products: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          name: string
          position: number
          price_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          name: string
          position?: number
          price_cents?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          name?: string
          position?: number
          price_cents?: number
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          id: string
          provider: string
          provider_customer_id: string | null
          provider_subscription_id: string | null
          restaurant_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          id?: string
          provider?: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          restaurant_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          id?: string
          provider?: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          restaurant_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: true
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          body: string
          created_at: string
          from_support: boolean
          id: string
          image_path: string | null
          read_at: string | null
          restaurant_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          from_support?: boolean
          id?: string
          image_path?: string | null
          read_at?: string | null
          restaurant_id: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          from_support?: boolean
          id?: string
          image_path?: string | null
          read_at?: string | null
          restaurant_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      table_links: {
        Row: {
          created_at: string
          id: string
          restaurant_id: string
          table_id: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          restaurant_id: string
          table_id?: string | null
          token?: string
        }
        Update: {
          created_at?: string
          id?: string
          restaurant_id?: string
          table_id?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "table_links_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "table_links_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "dining_tables"
            referencedColumns: ["id"]
          },
        ]
      }
      table_orders: {
        Row: {
          cleared: boolean
          created_at: string
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          id: string
          items: NonNullable<Json>
          order_type: string
          restaurant_id: string
          status: string
          table_id: string | null
          table_label: string
          total: number
          tracking_token: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cleared?: boolean
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          items?: NonNullable<Json>
          order_type?: string
          restaurant_id: string
          status?: string
          table_id?: string | null
          table_label?: string
          total?: number
          tracking_token?: string | null
          updated_at?: string
        }
        Update: {
          cleared?: boolean
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          items?: NonNullable<Json>
          order_type?: string
          restaurant_id?: string
          status?: string
          table_id?: string | null
          table_label?: string
          total?: number
          tracking_token?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "table_orders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "table_orders_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "dining_tables"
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
      venue_alert_reads: {
        Row: {
          alert_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alert_id: string
          read_at?: string
          user_id?: string
        }
        Update: {
          alert_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_alert_reads_alert_id_fkey"
            columns: ["alert_id"]
            isOneToOne: false
            referencedRelation: "venue_alerts"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_alerts: {
        Row: {
          cancelled: boolean
          created_at: string
          created_by: string
          id: string
          message: string
          restaurant_id: string
          scheduled_at: string
        }
        ComputedFields: never
        Insert: {
          cancelled?: boolean
          created_at?: string
          created_by?: string
          id?: string
          message: string
          restaurant_id: string
          scheduled_at: string
        }
        Update: {
          cancelled?: boolean
          created_at?: string
          created_by?: string
          id?: string
          message?: string
          restaurant_id?: string
          scheduled_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_alerts_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_email_notices: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          restaurant_ids: string[]
          sent_count: number
          skipped_count: number
          target_all: boolean
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          restaurant_ids?: string[]
          sent_count?: number
          skipped_count?: number
          target_all?: boolean
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          restaurant_ids?: string[]
          sent_count?: number
          skipped_count?: number
          target_all?: boolean
          title?: string
        }
        Relationships: []
      }
      venue_notification_preferences: {
        Row: {
          intelligence_enabled: boolean
          options: NonNullable<Json>
          restaurant_id: string
          statistics_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          intelligence_enabled?: boolean
          options?: NonNullable<Json>
          restaurant_id: string
          statistics_enabled?: boolean
        }
        Update: {
          intelligence_enabled?: boolean
          options?: NonNullable<Json>
          restaurant_id?: string
          statistics_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "venue_notification_preferences_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: true
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist: {
        Row: {
          created_at: string
          id: string
          name: string
          notes: string | null
          party: number
          phone: string | null
          restaurant_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          party?: number
          phone?: string | null
          restaurant_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          party?: number
          phone?: string | null
          restaurant_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "waitlist_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      zones: {
        Row: {
          active: boolean
          created_at: string
          decor: NonNullable<Json>
          height: number
          id: string
          name: string
          online: boolean
          position: number
          restaurant_id: string
          width: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          decor?: NonNullable<Json>
          height?: number
          id?: string
          name: string
          online?: boolean
          position?: number
          restaurant_id: string
          width?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          decor?: NonNullable<Json>
          height?: number
          id?: string
          name?: string
          online?: boolean
          position?: number
          restaurant_id?: string
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "zones_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      account_login_email: { Args: { _username: string }; Returns: string }
      admin_create_missing_table_links: {
        Args: { _restaurant_id: string }
        Returns: number
      }
      admin_owner_info: {
        Args: { _user_id: string }
        Returns: {
          created_at: string
          email: string
          last_sign_in_at: string
          username: string
        }[]
      }
      admin_set_trial_end: {
        Args: { _ends: string; _restaurant_id: string }
        Returns: undefined
      }
      admin_update_venue_location: {
        Args: {
          _address: string
          _city: string
          _postal_code: string
          _restaurant_id: string
        }
        Returns: undefined
      }
      admin_update_venue_record: {
        Args: {
          _needs_review?: boolean
          _notes?: string
          _restaurant_id: string
        }
        Returns: undefined
      }
      admin_venue_usernames: {
        Args: Record<PropertyKey, never>
        Returns: {
          user_id: string
          username: string
        }[]
      }
      booking_allowed: {
        Args: { _hours: Json; _rules: Json; _start: string; _timezone: string }
        Returns: boolean
      }
      booking_end: {
        Args: { _rules: Json; _start: string; _timezone: string }
        Returns: string
      }
      can_edit_room: { Args: { _restaurant_id: string }; Returns: boolean }
      claim_venue_alert: { Args: { _alert_id: string }; Returns: boolean }
      default_overview_layout: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      dish_rating_summary: {
        Args: { _restaurant_id: string }
        Returns: {
          avg_stars: number
          dish_id: string
          total: number
        }[]
      }
      find_free_table: {
        Args: {
          _end: string
          _exclude?: string
          _online_only: boolean
          _party: number
          _restaurant_id: string
          _start: string
        }
        Returns: string
      }
      has_account_access: {
        Args: { _environment: string; _user_id: string }
        Returns: boolean
      }
      has_orders_plan: { Args: { _restaurant_id: string }; Returns: boolean }
      has_perm: {
        Args: { _perm: string; _restaurant_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_takeaway_plan: { Args: { _restaurant_id: string }; Returns: boolean }
      is_member: { Args: { _restaurant_id: string }; Returns: boolean }
      is_owner: { Args: { _restaurant_id: string }; Returns: boolean }
      is_public_restaurant: {
        Args: { _restaurant_id: string }
        Returns: boolean
      }
      is_true_owner: { Args: { _restaurant_id: string }; Returns: boolean }
      manual_unit_totals: {
        Args: { _restaurant_id: string; _since: string }
        Returns: {
          dish_id: string
          name: string
          qty: number
        }[]
      }
      mark_support_read: {
        Args: { _as_support: boolean; _restaurant_id: string }
        Returns: undefined
      }
      move_reservation: {
        Args: { _id: string; _table_id: string }
        Returns: undefined
      }
      public_book: {
        Args: {
          _date: string
          _email: string
          _name: string
          _notes: string
          _party: number
          _phone: string
          _slug: string
          _time: string
        }
        Returns: string
      }
      public_booking_info: {
        Args: { _slug: string }
        Returns: {
          background_color: string
          booking_design: Json
          closed_days: number[]
          logo_url: string
          max_days_ahead: number
          name: string
          primary_color: string
          timezone: string
        }[]
      }
      public_place_order: {
        Args: { _items: Json; _token: string }
        Returns: string
      }
      public_place_takeaway: {
        Args: {
          _items: Json
          _name: string
          _phone: string
          _slug: string
          _tracking: string
        }
        Returns: string
      }
      public_slots: {
        Args: { _date: string; _party: number; _slug: string }
        Returns: {
          slot: string
        }[]
      }
      public_table_info: {
        Args: { _token: string }
        Returns: {
          options: Json
          orders_on: boolean
          restaurant_id: string
          table_label: string
        }[]
      }
      public_table_orders: {
        Args: { _token: string }
        Returns: {
          created_at: string
          id: string
          items: Json
          status: string
          total: number
        }[]
      }
      public_takeaway_info: { Args: { _slug: string }; Returns: boolean }
      public_takeaway_status: {
        Args: { _tracking: string }
        Returns: {
          created_at: string
          id: string
          status: string
          total: number
        }[]
      }
      rate_dish: {
        Args: { _dish_id: string; _session_id: string; _stars: number }
        Returns: undefined
      }
      reschedule_reservation: {
        Args: { _end: string; _id: string; _start: string; _table_id?: string }
        Returns: undefined
      }
      restaurant_billing_access: { Args: { _id: string }; Returns: boolean }
      review_reservation: {
        Args: { _accept: boolean; _id: string }
        Returns: undefined
      }
      set_room_mode: {
        Args: { _mode: string; _restaurant_id: string }
        Returns: undefined
      }
      staff_book: {
        Args: {
          _email: string
          _name: string
          _notes: string
          _party: number
          _phone: string
          _restaurant_id: string
          _source?: string
          _start: string
          _table_id?: string
        }
        Returns: string
      }
      staff_place_order: {
        Args: { _items: Json; _table_id: string }
        Returns: string
      }
      staff_place_takeaway: {
        Args: {
          _items: Json
          _name?: string
          _phone?: string
          _restaurant_id: string
        }
        Returns: string
      }
      submit_floor_plan: { Args: { _restaurant_id: string }; Returns: number }
      username_available: { Args: { _username: string }; Returns: boolean }
      venue_closed_dow: { Args: { _hours: Json }; Returns: number[] }
      venue_plan: { Args: { _restaurant_id: string }; Returns: string }
      venue_plans: {
        Args: { _ids: string[] }
        Returns: {
          plan: string
          restaurant_id: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
      member_role: "owner" | "manager" | "staff"
      restaurant_status:
        | "draft"
        | "demo"
        | "trial"
        | "active"
        | "grace"
        | "read_only"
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
      app_role: ["admin", "user"],
      member_role: ["owner", "manager", "staff"],
      restaurant_status: [
        "draft",
        "demo",
        "trial",
        "active",
        "grace",
        "read_only",
        "cancelled",
      ],
    },
  },
} as const
