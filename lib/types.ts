export type UserRole = 'admin' | 'user'

export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  role: UserRole
  dealership: string | null
  created_at: string
  updated_at: string
}

export interface CustomerProfile {
  id: string
  phone: string | null
  address: string | null
  city: string | null
  state: string | null
  zip: string | null
  date_of_birth: string | null
  employment_status: 'employed' | 'self_employed' | 'unemployed' | 'retired' | null
  employer_name: string | null
  monthly_income: number | null
  profile_completed: boolean
  created_at: string
  updated_at: string
}

export interface Dealer {
  id: string
  name: string
  phone: string | null
  location: string | null
  city: string | null
  state: string | null
  zip: string | null
  website: string | null
  is_primary: boolean
  created_at: string
  updated_at: string
}

export interface Vehicle {
  id: string
  vin: string | null
  stock_number: string | null
  year: number | null
  make: string | null
  model: string | null
  trim: string | null
  body_style: string | null
  condition: 'new' | 'used' | 'certified' | 'unknown'
  exterior_color: string | null
  interior_color: string | null
  engine: string | null
  transmission: string | null
  drivetrain: string | null
  fuel_type: string | null
  city_mpg: number | null
  highway_mpg: number | null
  mileage?: number | null
  description: string | null
}

export interface VehicleListing {
  id: string
  vehicle_id: string
  dealer_id: string | null
  price: number | null
  mileage: number | null
  listing_status: 'active' | 'sold' | 'removed' | 'unknown'
  detail_url: string
  first_seen_at: string
  vehicles?: Vehicle
  vehicle_images?: VehicleImage[]
}

export interface VehicleImage {
  id: string
  vehicle_id: string
  listing_id: string | null
  url: string
  thumbnail_url: string | null
  is_primary: boolean
  sort_order: number
}

export type ApplicationStatus =
  | 'pending'
  | 'documents_submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'

export interface Application {
  id: string
  customer_id: string
  dealer_id: string
  vehicle_id: string | null
  listing_id: string | null
  status: ApplicationStatus
  pre_qualified_amount: number | null
  notes: string | null
  admin_notes: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  created_at: string
  updated_at: string
  profiles?: Profile
  vehicle_listings?: VehicleListing
}

export type DocumentType =
  | 'photo_id_front'
  | 'photo_id_back'
  | 'proof_of_income'
  | 'bank_statement'
  | 'insurance_quote'
  | 'other'

export type DocumentStatus = 'pending' | 'verified' | 'rejected'

export interface ApplicationDocument {
  id: string
  application_id: string
  customer_id: string
  document_type: DocumentType
  file_name: string
  storage_path: string
  file_size: number | null
  mime_type: string | null
  status: DocumentStatus
  reupload_count: number
  created_at: string
  updated_at: string
}

export interface CustomerInvitation {
  id: string
  email: string
  dealer_id: string
  listing_id: string | null
  token: string
  created_by: string | null
  status: 'pending' | 'accepted' | 'expired'
  expires_at: string
  accepted_at: string | null
  created_at: string
}
