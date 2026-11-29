CREATE TABLE public.user_roles (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 role text NOT NULL CHECK (role IN ('admin','bendahara','resident','warga')),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
INSERT INTO public.user_roles(user_id,role) SELECT id,role FROM public.profiles;
CREATE OR REPLACE FUNCTION public.current_app_role() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$ SELECT role FROM public.user_roles WHERE user_id = (SELECT auth.uid()) LIMIT 1; $$;
CREATE POLICY roles_read ON public.user_roles FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()) OR public.current_app_role() = 'admin');
CREATE OR REPLACE FUNCTION public.create_account_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$ BEGIN INSERT INTO public.profiles(id,full_name) VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name') ON CONFLICT (id) DO NOTHING; RETURN NEW; END; $$;
REVOKE ALL ON FUNCTION public.create_account_profile() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER app_create_account_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_account_profile();
CREATE OR REPLACE FUNCTION public.provision_app_account(p_user_id uuid,p_actor_id uuid,p_full_name text,p_role text,p_home_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin') THEN RAISE EXCEPTION 'Hanya admin yang boleh membuat akun'; END IF;
 IF p_role NOT IN ('resident','bendahara') THEN RAISE EXCEPTION 'Peran akun tidak valid'; END IF;
 IF p_full_name IS NULL OR length(trim(p_full_name)) < 2 THEN RAISE EXCEPTION 'Nama wajib diisi'; END IF;
 IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=p_user_id) THEN RAISE EXCEPTION 'Akun sudah memiliki peran'; END IF;
 IF p_role='resident' THEN
  IF p_home_id IS NULL THEN RAISE EXCEPTION 'Rumah wajib dipilih'; END IF;
  PERFORM 1 FROM public.homes WHERE id=p_home_id AND is_active=true FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Rumah aktif tidak ditemukan'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE home_id=p_home_id AND id<>p_user_id) THEN RAISE EXCEPTION 'Rumah ini sudah memiliki akun utama'; END IF;
 ELSE
  IF p_home_id IS NOT NULL THEN RAISE EXCEPTION 'Akun bendahara tidak dihubungkan ke rumah'; END IF;
 END IF;
 INSERT INTO public.profiles(id,full_name,home_id) VALUES(p_user_id,trim(p_full_name),p_home_id) ON CONFLICT(id) DO UPDATE SET full_name=EXCLUDED.full_name,home_id=EXCLUDED.home_id;
 INSERT INTO public.user_roles(user_id,role) VALUES(p_user_id,p_role);
 INSERT INTO public.activity_logs(actor_id,activity,details) VALUES(p_actor_id,'account_created',jsonb_build_object('user_id',p_user_id,'full_name',trim(p_full_name),'role',p_role,'home_id',p_home_id));
END; $$;
REVOKE ALL ON FUNCTION public.provision_app_account(uuid,uuid,text,text,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.provision_app_account(uuid,uuid,text,text,uuid) TO service_role;