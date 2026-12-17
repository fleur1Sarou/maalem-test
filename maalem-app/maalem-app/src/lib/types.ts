export type Role = 'client' | 'maalem';
export type VerificationStatus = 'pending' | 'approved' | 'rejected';
export type RequestStatus =
  | 'pending' | 'assigned' | 'quote_sent' | 'quote_refused' | 'quote_accepted'
  | 'deposit_paid' | 'en_route' | 'done' | 'closed' | 'cancelled';

export interface Profile {
  id: string;
  role: Role;
  first_name: string;
  last_name: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  district: string | null;
  address: string | null;
  address_notes: string | null;
  lat: number | null;
  lng: number | null;
}

export interface ArtisanProfile {
  user_id: string;
  cni_number: string;
  cni_expiry: string;
  trades: string[];
  zones: string[];
  experience: string | null;
  accepts_urgent: boolean;
  verification_status: VerificationStatus;
}

export interface ServiceRequest {
  id: string;
  client_id: string;
  artisan_id: string | null;
  category: string;
  problem_type: string | null;
  description: string | null;
  photos: string[];
  city: string | null;
  district: string | null;
  address: string | null;
  address_notes: string | null;
  requested_date: string;
  slot: string;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
}

export interface Quote {
  id: string;
  request_id: string;
  diagnosis: string;
  labor_mad: number;
  parts_mad: number;
  duration: string | null;
  total_mad: number;
  deposit_mad: number;
}

export interface Payment {
  id: string;
  kind: 'deposit' | 'balance';
  amount_mad: number;
  method: string;
  status: 'pending' | 'confirmed' | 'failed' | 'refunded';
  created_at: string;
}
