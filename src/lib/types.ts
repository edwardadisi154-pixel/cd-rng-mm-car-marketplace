// Row shapes, matching supabase/migrations/0001_init.sql.

export type ListingType = "sale" | "hire" | "sourcing";
export type CarStatus = "available" | "reserved" | "sold" | "hidden";

export interface Car {
  id: string;
  listing_type: ListingType;
  status: CarStatus;
  make: string;
  model: string;
  variant: string | null;
  year: number;
  mileage: number | null;
  fuel: string | null;
  transmission: string | null;
  body_type: string | null;
  colour: string | null;
  doors: number | null;
  seats: number | null;
  engine_size: number | null;
  price_pence: number | null;
  hire_daily_pence: number | null;
  hire_weekly_pence: number | null;
  hire_deposit_pence: number | null;
  seller_type: "dealer" | "private";
  location: string | null;
  description: string | null;
  features: string[];
  photos: string[];
  spin_photos: string[];
  model_url: string | null;
  spin_video_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Settings {
  id: number;
  sourcing_fee_pence: number;
  sourcing_days: number;
  match_threshold: number;
  payment_instructions: string;
  contact_email: string | null;
  contact_phone: string | null;
}

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: "customer" | "admin";
}

export interface Enquiry {
  id: string;
  car_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  message: string | null;
  status: "new" | "contacted" | "closed";
  created_at: string;
}

export type BookingStatus = "requested" | "confirmed" | "declined" | "cancelled";

export interface HireBooking {
  id: string;
  car_id: string;
  name: string;
  email: string;
  phone: string | null;
  start_date: string;
  end_date: string;
  message: string | null;
  status: BookingStatus;
  quote_pence: number | null;
  created_at: string;
}

export interface SourcingRequest {
  id: string;
  user_id: string;
  budget_min_pence: number | null;
  budget_max_pence: number;
  makes: string[];
  models: string[];
  body_types: string[];
  fuel_types: string[];
  transmissions: string[];
  min_year: number | null;
  max_mileage: number | null;
  min_seats: number | null;
  must_have_features: string[];
  location: string | null;
  notes: string | null;
  payment_reference: string;
  paid_at: string | null;
  amount_paid_pence: number | null;
  access_until: string | null;
  closed: boolean;
  created_at: string;
  updated_at: string;
}

export type GuidanceStatus =
  | "new" | "quoted" | "accepted" | "in_progress" | "completed" | "declined" | "cancelled";

export interface GuidanceRequest {
  id: string;
  user_id: string;
  sourcing_request_id: string | null;
  car_id: string | null;
  car_summary: string | null;
  message: string | null;
  status: GuidanceStatus;
  fee_pence: number | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Match {
  score: number;
  car: Car;
}
