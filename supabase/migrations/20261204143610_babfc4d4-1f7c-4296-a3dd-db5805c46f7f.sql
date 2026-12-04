CREATE TABLE public.rt_bank_account (
  id boolean PRIMARY KEY DEFAULT true,
  bank_name text NOT NULL DEFAULT 'Bank Mandiri',
  account_number text NOT NULL DEFAULT '',
  account_name text NOT NULL DEFAULT '',
  transfer_note text,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT rt_bank_account_single CHECK (id)
);
GRANT SELECT, INSERT, UPDATE ON public.rt_bank_account TO authenticated;
GRANT ALL ON public.rt_bank_account TO service_role;
ALTER TABLE public.rt_bank_account ENABLE ROW LEVEL SECURITY;
CREATE POLICY bank_read ON public.rt_bank_account FOR SELECT TO authenticated USING (public.current_app_role() IS NOT NULL);
CREATE POLICY bank_admin_insert ON public.rt_bank_account FOR INSERT TO authenticated WITH CHECK (public.current_app_role() = 'admin');
CREATE POLICY bank_admin_update ON public.rt_bank_account FOR UPDATE TO authenticated USING (public.current_app_role() = 'admin') WITH CHECK (public.current_app_role() = 'admin');
CREATE OR REPLACE FUNCTION public.touch_rt_bank_account() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$ BEGIN NEW.updated_at = now(); NEW.updated_by = auth.uid(); RETURN NEW; END $$;
CREATE TRIGGER touch_rt_bank_account BEFORE INSERT OR UPDATE ON public.rt_bank_account FOR EACH ROW EXECUTE FUNCTION public.touch_rt_bank_account();
INSERT INTO public.rt_bank_account(id) VALUES (true);