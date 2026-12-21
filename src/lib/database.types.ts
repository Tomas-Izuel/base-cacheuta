
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "accounts": {
                  Row: {
                    "active": boolean,"alias": string | null,"cbu": string | null,"created_at": string,"created_by": string | null,"holder_name": string,"id": number,"label": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"alias"?: string | null,"cbu"?: string | null,"created_at"?: string,"created_by"?: string | null,"holder_name": string,"id"?: never,"label": string
                  }
                  Update: {
                    "active"?: boolean,"alias"?: string | null,"cbu"?: string | null,"created_at"?: string,"created_by"?: string | null,"holder_name"?: string,"id"?: never,"label"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "accounts_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"activities": {
                  Row: {
                    "active": boolean,"capacity": number,"created_at": string,"created_by": string | null,"guide_rate_cents": number,"id": number,"name": string,"price_cents": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"capacity": number,"created_at"?: string,"created_by"?: string | null,"guide_rate_cents"?: number,"id"?: never,"name": string,"price_cents": number
                  }
                  Update: {
                    "active"?: boolean,"capacity"?: number,"created_at"?: string,"created_by"?: string | null,"guide_rate_cents"?: number,"id"?: never,"name"?: string,"price_cents"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "activities_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"app_users": {
                  Row: {
                    "active": boolean,"created_at": string,"created_by": string | null,"email": string,"full_name": string,"id": string,"must_change_password": boolean,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"email": string,"full_name": string,"id": string,"must_change_password"?: boolean,"role": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"email"?: string,"full_name"?: string,"id"?: string,"must_change_password"?: boolean,"role"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "app_users_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"booking_extras": {
                  Row: {
                    "booking_id": number,"extra_id": number,"from_promo": boolean,"quantity": number,"unit_price_cents": number
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id": number,"extra_id": number,"from_promo"?: boolean,"quantity": number,"unit_price_cents": number
                  }
                  Update: {
                    "booking_id"?: number,"extra_id"?: number,"from_promo"?: boolean,"quantity"?: number,"unit_price_cents"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_extras_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "booking_summaries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_extras_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_extras_extra_id_fkey"
      columns: ["extra_id"]
isOneToOne: false
      referencedRelation: "extras"
      referencedColumns: ["id"]
    }
                  ]
                },"bookings": {
                  Row: {
                    "activity_cents": number | null,"cancel_reason": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"commission_cents": number | null,"commission_on": string | null,"created_at": string,"created_by": string | null,"departure_id": number,"hold_expires_at": string | null,"holder_email": string | null,"holder_name": string,"holder_phone": string,"id": number,"list_cents": number | null,"notes": string | null,"pack_id": number | null,"passengers": number,"promo_id": number | null,"promoter_id": number | null,"promoter_payment_id": number | null,"status": string,"unit_price_cents": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_cents"?: never,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_cents"?: number | null,"commission_on"?: string | null,"created_at"?: string,"created_by"?: string | null,"departure_id": number,"hold_expires_at"?: string | null,"holder_email"?: string | null,"holder_name": string,"holder_phone": string,"id"?: never,"list_cents"?: number | null,"notes"?: string | null,"pack_id"?: number | null,"passengers": number,"promo_id"?: number | null,"promoter_id"?: number | null,"promoter_payment_id"?: number | null,"status": string,"unit_price_cents": number
                  }
                  Update: {
                    "activity_cents"?: never,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"commission_cents"?: number | null,"commission_on"?: string | null,"created_at"?: string,"created_by"?: string | null,"departure_id"?: number,"hold_expires_at"?: string | null,"holder_email"?: string | null,"holder_name"?: string,"holder_phone"?: string,"id"?: never,"list_cents"?: number | null,"notes"?: string | null,"pack_id"?: number | null,"passengers"?: number,"promo_id"?: number | null,"promoter_id"?: number | null,"promoter_payment_id"?: number | null,"status"?: string,"unit_price_cents"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_departure_id_fkey"
      columns: ["departure_id"]
isOneToOne: false
      referencedRelation: "departures"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_pack_id_fkey"
      columns: ["pack_id"]
isOneToOne: false
      referencedRelation: "booking_summaries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_pack_id_fkey"
      columns: ["pack_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_promo_id_fkey"
      columns: ["promo_id"]
isOneToOne: false
      referencedRelation: "promos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_promoter_id_fkey"
      columns: ["promoter_id"]
isOneToOne: false
      referencedRelation: "promoters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_promoter_payment_id_fkey"
      columns: ["promoter_payment_id"]
isOneToOne: false
      referencedRelation: "promoter_payments"
      referencedColumns: ["id"]
    }
                  ]
                },"departures": {
                  Row: {
                    "activity_id": number,"created_at": string,"created_by": string | null,"date": string,"id": number,"start_time": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id": number,"created_at"?: string,"created_by"?: string | null,"date": string,"id"?: never,"start_time": string
                  }
                  Update: {
                    "activity_id"?: number,"created_at"?: string,"created_by"?: string | null,"date"?: string,"id"?: never,"start_time"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "departures_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "departures_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"expenses": {
                  Row: {
                    "activity_id": number | null,"amount_cents": number,"category": string,"created_at": string,"created_by": string | null,"detail": string | null,"id": number,"spent_on": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id"?: number | null,"amount_cents": number,"category": string,"created_at"?: string,"created_by"?: string | null,"detail"?: string | null,"id"?: never,"spent_on": string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "activity_id"?: number | null,"amount_cents"?: number,"category"?: string,"created_at"?: string,"created_by"?: string | null,"detail"?: string | null,"id"?: never,"spent_on"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_voided_by_fkey"
      columns: ["voided_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"extras": {
                  Row: {
                    "active": boolean,"created_at": string,"created_by": string | null,"id": number,"name": string,"price_cents": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"id"?: never,"name": string,"price_cents": number
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"id"?: never,"name"?: string,"price_cents"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "extras_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"guide_counts": {
                  Row: {
                    "activity_id": number,"created_at": string,"created_by": string | null,"guide_id": number,"guide_payment_id": number | null,"id": number,"runs": number,"subtotal_cents": number | null,"unit_rate_cents": number,"work_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id": number,"created_at"?: string,"created_by"?: string | null,"guide_id": number,"guide_payment_id"?: number | null,"id"?: never,"runs": number,"subtotal_cents"?: never,"unit_rate_cents": number,"work_date": string
                  }
                  Update: {
                    "activity_id"?: number,"created_at"?: string,"created_by"?: string | null,"guide_id"?: number,"guide_payment_id"?: number | null,"id"?: never,"runs"?: number,"subtotal_cents"?: never,"unit_rate_cents"?: number,"work_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guide_counts_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guide_counts_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guide_counts_guide_id_fkey"
      columns: ["guide_id"]
isOneToOne: false
      referencedRelation: "guides"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guide_counts_guide_payment_id_fkey"
      columns: ["guide_payment_id"]
isOneToOne: false
      referencedRelation: "guide_payments"
      referencedColumns: ["id"]
    }
                  ]
                },"guide_payments": {
                  Row: {
                    "amount_cents": number,"created_at": string,"created_by": string | null,"guide_id": number,"id": number,"method": string,"notes": string | null,"paid_on": string,"payout_account": string | null,"period_to": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"created_by"?: string | null,"guide_id": number,"id"?: never,"method": string,"notes"?: string | null,"paid_on": string,"payout_account"?: string | null,"period_to": string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"created_by"?: string | null,"guide_id"?: number,"id"?: never,"method"?: string,"notes"?: string | null,"paid_on"?: string,"payout_account"?: string | null,"period_to"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "guide_payments_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guide_payments_guide_id_fkey"
      columns: ["guide_id"]
isOneToOne: false
      referencedRelation: "guides"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guide_payments_voided_by_fkey"
      columns: ["voided_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"guides": {
                  Row: {
                    "active": boolean,"created_at": string,"created_by": string | null,"full_name": string,"id": number,"payout_account": string | null,"phone": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"full_name": string,"id"?: never,"payout_account"?: string | null,"phone": string,"user_id"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"full_name"?: string,"id"?: never,"payout_account"?: string | null,"phone"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "guides_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guides_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"holidays": {
                  Row: {
                    "active": boolean,"created_at": string,"created_by": string | null,"date": string,"id": number,"imported": boolean,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"date": string,"id"?: never,"imported"?: boolean,"name": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"date"?: string,"id"?: never,"imported"?: boolean,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "holidays_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "account_id": number | null,"booking_id": number,"collected_cents": number | null,"covered_cents": number,"created_at": string,"created_by": string | null,"discount_cents": number,"id": number,"method": string,"notes": string | null,"paid_on": string,"receipt_path": string | null,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id"?: number | null,"booking_id": number,"collected_cents"?: never,"covered_cents": number,"created_at"?: string,"created_by"?: string | null,"discount_cents"?: number,"id"?: never,"method": string,"notes"?: string | null,"paid_on": string,"receipt_path"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "account_id"?: number | null,"booking_id"?: number,"collected_cents"?: never,"covered_cents"?: number,"created_at"?: string,"created_by"?: string | null,"discount_cents"?: number,"id"?: never,"method"?: string,"notes"?: string | null,"paid_on"?: string,"receipt_path"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "booking_summaries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_voided_by_fkey"
      columns: ["voided_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"promo_activities": {
                  Row: {
                    "activity_id": number,"promo_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id": number,"promo_id": number
                  }
                  Update: {
                    "activity_id"?: number,"promo_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "promo_activities_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "promo_activities_promo_id_fkey"
      columns: ["promo_id"]
isOneToOne: false
      referencedRelation: "promos"
      referencedColumns: ["id"]
    }
                  ]
                },"promo_extras": {
                  Row: {
                    "extra_id": number,"promo_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "extra_id": number,"promo_id": number
                  }
                  Update: {
                    "extra_id"?: number,"promo_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "promo_extras_extra_id_fkey"
      columns: ["extra_id"]
isOneToOne: false
      referencedRelation: "extras"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "promo_extras_promo_id_fkey"
      columns: ["promo_id"]
isOneToOne: false
      referencedRelation: "promos"
      referencedColumns: ["id"]
    }
                  ]
                },"promos": {
                  Row: {
                    "active": boolean,"created_at": string,"created_by": string | null,"id": number,"max_passengers": number | null,"name": string,"price_cents": number,"pricing": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"id"?: never,"max_passengers"?: number | null,"name": string,"price_cents": number,"pricing": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"id"?: never,"max_passengers"?: number | null,"name"?: string,"price_cents"?: number,"pricing"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "promos_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"promoter_payments": {
                  Row: {
                    "amount_cents": number,"created_at": string,"created_by": string | null,"id": number,"method": string,"notes": string | null,"paid_on": string,"payout_account": string | null,"period_to": string,"promoter_id": number,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"created_by"?: string | null,"id"?: never,"method": string,"notes"?: string | null,"paid_on": string,"payout_account"?: string | null,"period_to": string,"promoter_id": number,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"created_by"?: string | null,"id"?: never,"method"?: string,"notes"?: string | null,"paid_on"?: string,"payout_account"?: string | null,"period_to"?: string,"promoter_id"?: number,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "promoter_payments_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "promoter_payments_promoter_id_fkey"
      columns: ["promoter_id"]
isOneToOne: false
      referencedRelation: "promoters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "promoter_payments_voided_by_fkey"
      columns: ["voided_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"promoters": {
                  Row: {
                    "active": boolean,"commission_mode": string,"commission_value": number,"created_at": string,"created_by": string | null,"full_name": string,"id": number,"payout_account": string,"phone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"commission_mode": string,"commission_value": number,"created_at"?: string,"created_by"?: string | null,"full_name": string,"id"?: never,"payout_account": string,"phone": string
                  }
                  Update: {
                    "active"?: boolean,"commission_mode"?: string,"commission_value"?: number,"created_at"?: string,"created_by"?: string | null,"full_name"?: string,"id"?: never,"payout_account"?: string,"phone"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "promoters_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"schedule_slots": {
                  Row: {
                    "activity_id": number,"created_at": string,"created_by": string | null,"id": number,"season_id": number,"start_time": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id": number,"created_at"?: string,"created_by"?: string | null,"id"?: never,"season_id": number,"start_time": string
                  }
                  Update: {
                    "activity_id"?: number,"created_at"?: string,"created_by"?: string | null,"id"?: never,"season_id"?: number,"start_time"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "schedule_slots_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedule_slots_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedule_slots_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "seasons"
      referencedColumns: ["id"]
    }
                  ]
                },"seasons": {
                  Row: {
                    "created_at": string,"created_by": string | null,"ends_on": string,"id": number,"name": string,"starts_on": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"ends_on": string,"id"?: never,"name": string,"starts_on": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"ends_on"?: string,"id"?: never,"name"?: string,"starts_on"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "seasons_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "booking_summaries": {
                  Row: {
                    "activity_cents": number | null,"activity_id": number,"activity_name": string,"balance_cents": number | null,"cancel_reason": string | null,"cancelled_at": string | null,"collected_cents": number | null,"commission_cents": number | null,"commission_on": string | null,"commission_settled": boolean | null,"covered_cents": number | null,"created_at": string,"created_by": string | null,"date": string,"departure_id": number,"deposit_cents": number | null,"effective_status": string | null,"hold_expires_at": string | null,"holder_email": string | null,"holder_name": string,"holder_phone": string,"id": number,"list_cents": number | null,"notes": string | null,"occupies": boolean | null,"pack_id": number | null,"passengers": number,"payment_status": string | null,"promo_id": number | null,"promo_name": string | null,"promoter_id": number | null,"promoter_name": string | null,"start_time": string,"status": string,"total_cents": number | null,"unit_price_cents": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "bookings_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_departure_id_fkey"
      columns: ["departure_id"]
isOneToOne: false
      referencedRelation: "departures"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_pack_id_fkey"
      columns: ["pack_id"]
isOneToOne: false
      referencedRelation: "booking_summaries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_pack_id_fkey"
      columns: ["pack_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_promo_id_fkey"
      columns: ["promo_id"]
isOneToOne: false
      referencedRelation: "promos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_promoter_id_fkey"
      columns: ["promoter_id"]
isOneToOne: false
      referencedRelation: "promoters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "departures_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "add_expense":
{ Args: { "p_activity_id": number,"p_amount_cents": number,"p_category": string,"p_detail": string,"p_spent_on": string }; Returns: number
                           },
"booking_pack":
{ Args: { "p_booking_id": number }; Returns: Json
                           },
"calendar_range":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"cancel_pack":
{ Args: { "p_booking_id": number,"p_reason": string }; Returns: undefined
                           },
"create_app_user":
{ Args: { "p_created_by": string,"p_email": string,"p_full_name": string,"p_guide_id"?: number,"p_guide_phone"?: string,"p_id": string,"p_role": string }; Returns: undefined
                           },
"create_booking":
{ Args: { "p_activity_id": number,"p_date": string,"p_extras": Json,"p_force"?: boolean,"p_holder_email": string,"p_holder_name": string,"p_holder_phone": string,"p_notes": string,"p_passengers": number,"p_promoter_id"?: number,"p_start_time": string }; Returns: number
                           },
"create_promo_booking":
{ Args: { "p_date": string,"p_extras": Json,"p_force"?: boolean,"p_holder_email": string,"p_holder_name": string,"p_holder_phone": string,"p_notes": string,"p_passengers": number,"p_promo_id": number,"p_promoter_id"?: number,"p_times": Json }; Returns: number
                           },
"day_schedule":
{ Args: { "p_date": string }; Returns: Json
                           },
"expense_list":
{ Args: { "p_activity_id": number,"p_category": string,"p_from": string,"p_limit": number,"p_offset": number,"p_to": string }; Returns: Json
                           },
"finance_summary":
{ Args: { "p_activity_id"?: number,"p_from": string,"p_to": string }; Returns: Json
                           },
"guide_day_totals":
{ Args: { "p_date": string }; Returns: Json
                           },
"guide_settlement":
{ Args: { "p_until": string }; Returns: Json
                           },
"guide_settlement_totals":
{ Args: { "p_until": string }; Returns: Json
                           },
"import_holidays":
{ Args: { "p_rows": Json,"p_year": number }; Returns: Json
                           },
"income_list":
{ Args: { "p_activity_id": number,"p_from": string,"p_limit": number,"p_method": string,"p_offset": number,"p_to": string }; Returns: Json
                           },
"pay_guide":
{ Args: { "p_expected_cents": number,"p_guide_id": number,"p_method": string,"p_notes": string,"p_paid_on": string,"p_period_to": string }; Returns: number
                           },
"pay_promoter":
{ Args: { "p_expected_cents": number,"p_method": string,"p_notes": string,"p_paid_on": string,"p_period_to": string,"p_promoter_id": number }; Returns: number
                           },
"promo_performance":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"promoter_settlement":
{ Args: { "p_until": string }; Returns: Json
                           },
"promoter_settlement_totals":
{ Args: { "p_until": string }; Returns: Json
                           },
"register_payment":
{ Args: { "p_account_id": number,"p_booking_id": number,"p_covered_cents": number,"p_discount_cents": number,"p_method": string,"p_notes": string,"p_paid_on": string,"p_promoter_id"?: number,"p_receipt_path": string }; Returns: number
                           },
"revoke_user_sessions":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"save_promo":
{ Args: { "p_activity_ids": (number)[],"p_extra_ids": (number)[],"p_id": number,"p_max_passengers": number,"p_name": string,"p_price_cents": number,"p_pricing": string }; Returns: number
                           },
"set_booking_commission":
{ Args: { "p_booking_id": number,"p_promoter_id": number }; Returns: undefined
                           },
"set_booking_status":
{ Args: { "p_booking_id": number,"p_force"?: boolean,"p_reason"?: string,"p_status": string }; Returns: undefined
                           },
"set_guide_day_counts":
{ Args: { "p_counts": Json,"p_guide_id": number,"p_work_date": string }; Returns: undefined
                           },
"void_expense":
{ Args: { "p_expense_id": number,"p_reason": string }; Returns: undefined
                           },
"void_guide_payment":
{ Args: { "p_payment_id": number,"p_reason": string }; Returns: undefined
                           },
"void_payment":
{ Args: { "p_payment_id": number,"p_reason": string }; Returns: undefined
                           },
"void_promoter_payment":
{ Args: { "p_payment_id": number,"p_reason": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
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
  "public": {
          Enums: {
            
          }
        }
} as const
