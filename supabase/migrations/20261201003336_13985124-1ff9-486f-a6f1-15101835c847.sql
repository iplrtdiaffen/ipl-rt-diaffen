CREATE TABLE public.resident_registration_catalog (username text PRIMARY KEY,home_id uuid NOT NULL,house_code text NOT NULL,account_kind text NOT NULL,available boolean NOT NULL,is_active boolean NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.resident_registration_catalog TO anon,authenticated;
GRANT ALL ON public.resident_registration_catalog TO service_role;
ALTER TABLE public.resident_registration_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY registration_public_read ON public.resident_registration_catalog FOR SELECT TO anon,authenticated USING(is_active=true);
INSERT INTO public.resident_registration_catalog(username,home_id,house_code,account_kind,available,is_active) SELECT s.username,s.home_id,h.house_code,s.account_kind,s.status='empty',coalesce(h.is_active,false) FROM public.resident_account_slots s JOIN public.homes h ON h.id=s.home_id;
CREATE FUNCTION public.sync_resident_registration_catalog() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 INSERT INTO public.resident_registration_catalog(username,home_id,house_code,account_kind,available,is_active) SELECT NEW.username,NEW.home_id,h.house_code,NEW.account_kind,NEW.status='empty',coalesce(h.is_active,false) FROM public.homes h WHERE h.id=NEW.home_id ON CONFLICT(username) DO UPDATE SET available=EXCLUDED.available,house_code=EXCLUDED.house_code,is_active=EXCLUDED.is_active,updated_at=now(); RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.sync_resident_registration_catalog() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER sync_resident_registration_catalog AFTER INSERT OR UPDATE ON public.resident_account_slots FOR EACH ROW EXECUTE FUNCTION public.sync_resident_registration_catalog();
CREATE FUNCTION public.sync_registration_home() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN UPDATE public.resident_registration_catalog SET house_code=NEW.house_code,is_active=coalesce(NEW.is_active,false),updated_at=now() WHERE home_id=NEW.id; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.sync_registration_home() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER sync_registration_home AFTER UPDATE OF house_code,is_active ON public.homes FOR EACH ROW EXECUTE FUNCTION public.sync_registration_home();
CREATE OR REPLACE FUNCTION public.resident_registration_directory() RETURNS TABLE(home_id uuid,house_code text,username text,account_kind text,available boolean) LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$ SELECT c.home_id,c.house_code,c.username,c.account_kind,c.available FROM public.resident_registration_catalog c WHERE c.is_active=true ORDER BY c.username $$;
CREATE INDEX resident_slot_contact_idx ON public.resident_account_slots(resident_id);