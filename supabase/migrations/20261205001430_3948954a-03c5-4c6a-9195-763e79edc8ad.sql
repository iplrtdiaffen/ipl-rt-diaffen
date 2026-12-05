CREATE TABLE public.payment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  home_id uuid NOT NULL REFERENCES public.homes(id),
  submitted_by uuid NOT NULL,
  amount bigint NOT NULL,
  transfer_date date NOT NULL,
  sender_name text NOT NULL,
  proof_path text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  reject_reason text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  payment_id uuid REFERENCES public.payments(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payment_submissions TO authenticated;
GRANT ALL ON public.payment_submissions TO service_role;
ALTER TABLE public.payment_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY submission_read ON public.payment_submissions FOR SELECT TO authenticated
  USING (current_app_role() = ANY (ARRAY['admin','bendahara']) OR home_id = current_home_id());

CREATE OR REPLACE FUNCTION public.validate_payment_submission() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status NOT IN ('pending','approved','rejected') THEN RAISE EXCEPTION 'status tidak valid'; END IF;
  IF NEW.amount <= 0 THEN RAISE EXCEPTION 'nominal harus lebih dari 0'; END IF;
  NEW.updated_at = now();
  RETURN NEW;
END $$;
CREATE TRIGGER payment_submission_validate BEFORE INSERT OR UPDATE ON public.payment_submissions
  FOR EACH ROW EXECUTE FUNCTION public.validate_payment_submission();
CREATE INDEX payment_submissions_status_idx ON public.payment_submissions(status, created_at);

CREATE POLICY proof_upload_own_home ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'payment-proofs' AND (storage.foldername(name))[1] = current_home_id()::text);
CREATE POLICY proof_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'payment-proofs' AND (current_app_role() = ANY (ARRAY['admin','bendahara']) OR (storage.foldername(name))[1] = current_home_id()::text));