-- ============================================================
-- Cloudberry Dealership Portal — NEW TABLES ONLY
-- DO NOT modify any existing tables (profiles, dealers,
-- vehicles, vehicle_listings, vehicle_images, vehicle_features,
-- sources, user_vehicle_imports, recon_costs, user_competitors, match_cache)
-- ============================================================

-- Extended customer profile info (beyond existing profiles table)
CREATE TABLE IF NOT EXISTS public.customer_profiles (
  id uuid NOT NULL,
  phone text,
  address text,
  city text,
  state text,
  zip text,
  date_of_birth date,
  employment_status text CHECK (employment_status = ANY (ARRAY['employed','self_employed','unemployed','retired'])),
  employer_name text,
  monthly_income numeric,
  profile_completed boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT customer_profiles_pkey PRIMARY KEY (id),
  CONSTRAINT customer_profiles_id_fkey FOREIGN KEY (id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- Car purchase / finance applications
CREATE TABLE IF NOT EXISTS public.applications (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL,
  dealer_id uuid NOT NULL,
  vehicle_id uuid,
  listing_id uuid,
  status text NOT NULL DEFAULT 'pending' CHECK (status = ANY (ARRAY['pending','documents_submitted','under_review','approved','rejected'])),
  pre_qualified_amount numeric,
  notes text,
  admin_notes text,
  reviewed_by uuid,
  reviewed_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT applications_pkey PRIMARY KEY (id),
  CONSTRAINT applications_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.profiles(id),
  CONSTRAINT applications_dealer_id_fkey FOREIGN KEY (dealer_id) REFERENCES public.dealers(id),
  CONSTRAINT applications_vehicle_id_fkey FOREIGN KEY (vehicle_id) REFERENCES public.vehicles(id),
  CONSTRAINT applications_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.vehicle_listings(id),
  CONSTRAINT applications_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.profiles(id)
);

-- Documents uploaded for an application
CREATE TABLE IF NOT EXISTS public.application_documents (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  document_type text NOT NULL CHECK (document_type = ANY (ARRAY['photo_id_front','photo_id_back','proof_of_income','bank_statement','insurance_quote','other'])),
  file_name text NOT NULL,
  storage_path text NOT NULL,
  file_size bigint,
  mime_type text,
  status text NOT NULL DEFAULT 'pending' CHECK (status = ANY (ARRAY['pending','verified','rejected'])),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT application_documents_pkey PRIMARY KEY (id),
  CONSTRAINT application_documents_application_id_fkey FOREIGN KEY (application_id) REFERENCES public.applications(id) ON DELETE CASCADE,
  CONSTRAINT application_documents_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.profiles(id)
);

-- Customer invitations sent by admin
CREATE TABLE IF NOT EXISTS public.customer_invitations (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  email text NOT NULL,
  dealer_id uuid NOT NULL,
  listing_id uuid,
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  created_by uuid,
  status text NOT NULL DEFAULT 'pending' CHECK (status = ANY (ARRAY['pending','accepted','expired'])),
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT customer_invitations_pkey PRIMARY KEY (id),
  CONSTRAINT customer_invitations_dealer_id_fkey FOREIGN KEY (dealer_id) REFERENCES public.dealers(id),
  CONSTRAINT customer_invitations_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.vehicle_listings(id),
  CONSTRAINT customer_invitations_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id)
);

-- ============================================================
-- Row Level Security
-- ============================================================

ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_invitations ENABLE ROW LEVEL SECURITY;

-- Helper: check if current user is admin for a given dealership
CREATE OR REPLACE FUNCTION public.is_dealer_admin(dealer_uuid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND dealership = dealer_uuid
  );
$$;

-- customer_profiles policies
CREATE POLICY "Users can view own customer profile"
  ON public.customer_profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Users can update own customer profile"
  ON public.customer_profiles FOR UPDATE
  USING (id = auth.uid());

CREATE POLICY "Users can insert own customer profile"
  ON public.customer_profiles FOR INSERT
  WITH CHECK (id = auth.uid());

CREATE POLICY "Admins can view customer profiles in their dealership"
  ON public.customer_profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      JOIN public.applications a ON a.customer_id = p.id
      WHERE p.id = customer_profiles.id
        AND public.is_dealer_admin(a.dealer_id)
    )
  );

-- applications policies
CREATE POLICY "Users can view own applications"
  ON public.applications FOR SELECT
  USING (customer_id = auth.uid());

CREATE POLICY "Users can insert own applications"
  ON public.applications FOR INSERT
  WITH CHECK (customer_id = auth.uid());

CREATE POLICY "Users can update own pending applications"
  ON public.applications FOR UPDATE
  USING (customer_id = auth.uid() AND status IN ('pending', 'documents_submitted'));

CREATE POLICY "Admins can view applications for their dealership"
  ON public.applications FOR SELECT
  USING (public.is_dealer_admin(dealer_id));

CREATE POLICY "Admins can update applications for their dealership"
  ON public.applications FOR UPDATE
  USING (public.is_dealer_admin(dealer_id));

-- application_documents policies
CREATE POLICY "Users can view own documents"
  ON public.application_documents FOR SELECT
  USING (customer_id = auth.uid());

CREATE POLICY "Users can insert own documents"
  ON public.application_documents FOR INSERT
  WITH CHECK (customer_id = auth.uid());

CREATE POLICY "Admins can view documents for their dealership"
  ON public.application_documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_documents.application_id
        AND public.is_dealer_admin(a.dealer_id)
    )
  );

CREATE POLICY "Admins can update document status for their dealership"
  ON public.application_documents FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_documents.application_id
        AND public.is_dealer_admin(a.dealer_id)
    )
  );

-- customer_invitations policies
CREATE POLICY "Admins can manage invitations for their dealership"
  ON public.customer_invitations FOR ALL
  USING (public.is_dealer_admin(dealer_id));

-- ============================================================
-- Storage bucket for application documents (run via Supabase dashboard or CLI)
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES (
--   'application-documents',
--   'application-documents',
--   false,
--   10485760,  -- 10MB
--   ARRAY['image/jpeg','image/png','image/webp','application/pdf']
-- ) ON CONFLICT DO NOTHING;

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_applications_customer_id ON public.applications(customer_id);
CREATE INDEX IF NOT EXISTS idx_applications_dealer_id ON public.applications(dealer_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications(status);
CREATE INDEX IF NOT EXISTS idx_application_documents_application_id ON public.application_documents(application_id);
CREATE INDEX IF NOT EXISTS idx_application_documents_customer_id ON public.application_documents(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_invitations_email ON public.customer_invitations(email);
CREATE INDEX IF NOT EXISTS idx_customer_invitations_token ON public.customer_invitations(token);
