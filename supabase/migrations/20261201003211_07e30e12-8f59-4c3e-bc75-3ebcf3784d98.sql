CREATE TABLE public.resident_account_slots (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), home_id uuid NOT NULL REFERENCES public.homes(id), username text NOT NULL UNIQUE, account_kind text NOT NULL, user_id uuid UNIQUE, status text NOT NULL DEFAULT 'empty', full_name text, phone text, whatsapp_enabled boolean NOT NULL DEFAULT false, resident_id uuid REFERENCES public.residents(id), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(home_id,account_kind)
);
GRANT SELECT ON public.resident_account_slots TO authenticated;
GRANT ALL ON public.resident_account_slots TO service_role;
ALTER TABLE public.resident_account_slots ENABLE ROW LEVEL SECURITY;
CREATE POLICY slot_admin_read ON public.resident_account_slots FOR SELECT TO authenticated USING(public.current_app_role()='admin');
CREATE FUNCTION public.validate_resident_slot() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 IF NEW.account_kind NOT IN ('owner','occupant') OR NEW.status NOT IN ('empty','pending','approved') THEN RAISE EXCEPTION 'Slot akun tidak valid'; END IF;
 IF (NEW.status='empty') <> (NEW.user_id IS NULL) THEN RAISE EXCEPTION 'Status akun tidak sesuai'; END IF;
 NEW.updated_at=now(); RETURN NEW; END $$;
CREATE TRIGGER validate_resident_slot BEFORE INSERT OR UPDATE ON public.resident_account_slots FOR EACH ROW EXECUTE FUNCTION public.validate_resident_slot();
INSERT INTO public.resident_account_slots(home_id,username,account_kind)
 SELECT h.id,upper(regexp_replace(regexp_replace(h.house_code,'\s+No\s+','-','i'),'\s+','','g'))||s.suffix,s.kind FROM public.homes h CROSS JOIN (VALUES('-1','owner'),('-2','occupant')) s(suffix,kind);
CREATE FUNCTION public.resident_registration_directory() RETURNS TABLE(home_id uuid,house_code text,username text,account_kind text,available boolean) LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT s.home_id,h.house_code,s.username,s.account_kind,(s.status='empty') FROM public.resident_account_slots s JOIN public.homes h ON h.id=s.home_id WHERE h.is_active=true ORDER BY s.username $$;
REVOKE ALL ON FUNCTION public.resident_registration_directory() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resident_registration_directory() TO anon,authenticated,service_role;
CREATE FUNCTION public.claim_resident_slot(p_username text,p_user_id uuid,p_full_name text,p_phone text,p_whatsapp_enabled boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ DECLARE s public.resident_account_slots; n text; BEGIN
 SELECT * INTO s FROM public.resident_account_slots WHERE username=p_username FOR UPDATE;
 IF NOT FOUND OR s.status<>'empty' THEN RAISE EXCEPTION 'Slot akun tidak tersedia'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.homes WHERE id=s.home_id AND is_active=true) THEN RAISE EXCEPTION 'Rumah tidak aktif'; END IF;
 IF p_phone !~ '^62[0-9]{8,13}$' THEN RAISE EXCEPTION 'Nomor WhatsApp tidak valid'; END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.users WHERE id=p_user_id) OR EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=p_user_id) THEN RAISE EXCEPTION 'Akun tidak valid'; END IF;
 IF s.account_kind='owner' THEN SELECT full_name INTO n FROM public.residents WHERE home_id=s.home_id AND resident_type='owner' AND is_active=true AND valid_until IS NULL ORDER BY created_at DESC,id LIMIT 1;
 ELSE n=trim(p_full_name); END IF;
 IF n IS NULL OR length(n)<2 THEN RAISE EXCEPTION 'Nama pemilik resmi atau penghuni belum tersedia'; END IF;
 UPDATE public.resident_account_slots SET user_id=p_user_id,status='pending',full_name=n,phone=p_phone,whatsapp_enabled=p_whatsapp_enabled WHERE id=s.id;
 INSERT INTO public.activity_logs(activity,details) VALUES('resident_account_requested',jsonb_build_object('username',s.username,'home_id',s.home_id,'user_id',p_user_id));
 END $$;
REVOKE ALL ON FUNCTION public.claim_resident_slot(text,uuid,text,text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_resident_slot(text,uuid,text,text,boolean) TO service_role;
CREATE FUNCTION public.approve_resident_slot(p_username text,p_actor_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ DECLARE s public.resident_account_slots; r uuid; n text; BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin') THEN RAISE EXCEPTION 'Hanya Ketua RT'; END IF;
 SELECT * INTO s FROM public.resident_account_slots WHERE username=p_username FOR UPDATE;
 IF NOT FOUND OR s.status<>'pending' THEN RAISE EXCEPTION 'Permohonan tidak tersedia'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.homes WHERE id=s.home_id AND is_active=true) THEN RAISE EXCEPTION 'Rumah tidak aktif'; END IF;
 n=s.full_name;
 IF s.account_kind='owner' THEN SELECT id,full_name INTO r,n FROM public.residents WHERE home_id=s.home_id AND resident_type='owner' AND is_active=true AND valid_until IS NULL ORDER BY created_at DESC,id LIMIT 1;
 IF r IS NULL THEN RAISE EXCEPTION 'Pemilik resmi belum tersedia'; END IF;
 ELSE SELECT id INTO r FROM public.residents WHERE home_id=s.home_id AND resident_type<>'owner' AND is_active=true AND valid_until IS NULL AND lower(full_name)=lower(s.full_name) ORDER BY created_at DESC,id LIMIT 1;
 IF r IS NULL THEN INSERT INTO public.residents(home_id,full_name,resident_type,is_active,valid_from,phone,whatsapp_enabled,change_note) VALUES(s.home_id,n,'occupant',true,CURRENT_DATE,s.phone,s.whatsapp_enabled,'Pendaftaran akun disetujui Ketua RT') RETURNING id INTO r; END IF;
 END IF;
 UPDATE public.residents SET phone=s.phone,whatsapp_enabled=s.whatsapp_enabled WHERE id=r;
 INSERT INTO public.profiles(id,full_name,home_id) VALUES(s.user_id,n,s.home_id) ON CONFLICT(id) DO UPDATE SET full_name=EXCLUDED.full_name,home_id=EXCLUDED.home_id;
 INSERT INTO public.user_roles(user_id,role) VALUES(s.user_id,'resident');
 UPDATE public.resident_account_slots SET status='approved',full_name=n,resident_id=r WHERE id=s.id;
 INSERT INTO public.activity_logs(actor_id,activity,details) VALUES(p_actor_id,'resident_account_approved',jsonb_build_object('username',s.username,'home_id',s.home_id,'user_id',s.user_id));
 END $$;
REVOKE ALL ON FUNCTION public.approve_resident_slot(text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.approve_resident_slot(text,uuid) TO service_role;
CREATE FUNCTION public.release_resident_slot(p_username text,p_actor_id uuid,p_user_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ DECLARE s public.resident_account_slots; BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin') THEN RAISE EXCEPTION 'Hanya Ketua RT'; END IF;
 SELECT * INTO s FROM public.resident_account_slots WHERE username=p_username FOR UPDATE;
 IF NOT FOUND OR s.user_id IS DISTINCT FROM p_user_id OR s.user_id IS NULL THEN RAISE EXCEPTION 'Akun tidak tersedia'; END IF;
 IF EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=s.user_id AND role NOT IN ('resident','warga')) THEN RAISE EXCEPTION 'Akun pengurus tidak boleh dihapus melalui slot warga'; END IF;
 DELETE FROM public.user_roles WHERE user_id=s.user_id;
 DELETE FROM public.profiles WHERE id=s.user_id;
 INSERT INTO public.activity_logs(actor_id,activity,details) VALUES(p_actor_id,'resident_login_removed',jsonb_build_object('username',s.username,'user_id',s.user_id,'home_id',s.home_id,'full_name',s.full_name));
 UPDATE public.resident_account_slots SET user_id=NULL,status='empty',full_name=NULL,phone=NULL,whatsapp_enabled=false,resident_id=NULL WHERE id=s.id;
 END $$;
REVOKE ALL ON FUNCTION public.release_resident_slot(text,uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.release_resident_slot(text,uuid,uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.provision_app_account(p_user_id uuid,p_actor_id uuid,p_full_name text,p_role text,p_home_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=p_actor_id AND role='admin') THEN RAISE EXCEPTION 'Hanya admin yang boleh membuat akun'; END IF;
 IF p_role NOT IN ('admin','bendahara') OR p_home_id IS NOT NULL THEN RAISE EXCEPTION 'Gunakan pendaftaran mandiri untuk akun warga'; END IF;
 IF p_full_name IS NULL OR length(trim(p_full_name))<2 THEN RAISE EXCEPTION 'Nama wajib diisi'; END IF;
 IF EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=p_user_id) THEN RAISE EXCEPTION 'Akun sudah memiliki peran'; END IF;
 INSERT INTO public.profiles(id,full_name,home_id) VALUES(p_user_id,trim(p_full_name),NULL) ON CONFLICT(id) DO UPDATE SET full_name=EXCLUDED.full_name,home_id=NULL;
 INSERT INTO public.user_roles(user_id,role) VALUES(p_user_id,p_role);
 INSERT INTO public.activity_logs(actor_id,activity,details) VALUES(p_actor_id,'account_created',jsonb_build_object('user_id',p_user_id,'full_name',trim(p_full_name),'role',p_role));
 END $$;