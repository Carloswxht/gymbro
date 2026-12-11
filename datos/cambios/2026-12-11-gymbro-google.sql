-- =====================================================================
-- Gymbro · v122 · entrar con Google (11 dic 2026)
-- ---------------------------------------------------------------------
-- La app entra primero con «Continuar con Google» (Supabase Auth, proveedor
-- Google). Quien ya tiene cuenta con ese mismo correo entra sin más:
-- Supabase une Google a su cuenta de siempre (mismo auth.users, mismo
-- historial), así que no hace falta nada en la base.
--
-- Para quien entra con Google y aún no tiene cuenta en el gimnasio:
--   · crear_cuenta_google_gymbro(p_slug): si el gimnasio tiene el registro
--     libre, le da de alta como socio con su cuenta de Google (la que ya
--     tiene sesión). Solo cuentas que han entrado con Google y con el correo
--     verificado; nunca un correo que ya sea de otra cuenta de autonomIA Lab.
--     La contraseña de comun.usuarios es una al azar que nadie sabe: si un
--     día quiere entrar con contraseña, usa «¿Has olvidado tu contraseña?».
-- Solo añade una función: la web anterior sigue igual. Se puede repetir.
-- =====================================================================

begin;

create or replace function public.crear_cuenta_google_gymbro(p_slug text)
returns jsonb
language plpgsql security definer
set search_path = public, comun, gymbro, privado, pg_temp
as $$
declare
  n comun.negocios;
  v_uid uuid := auth.uid();
  au record;
  v_email text;
  v_nombre text;
  v_id int;
begin
  if v_uid is null then
    raise exception 'SESION_CADUCADA';
  end if;
  n := privado.negocio_gymbro(p_slug);
  if not coalesce((select registro_abierto from gymbro.ajustes_gymbro where negocio_id = n.id), false) then
    raise exception 'REGISTRO_CERRADO';
  end if;
  select u.email, u.email_confirmed_at, u.raw_app_meta_data, u.raw_user_meta_data
    into au from auth.users u where u.id = v_uid;
  if not found or au.email_confirmed_at is null
     or not coalesce(au.raw_app_meta_data -> 'providers', '[]'::jsonb) ? 'google' then
    raise exception 'SESION_CADUCADA';
  end if;
  v_email := privado.limpiar_correo(au.email);
  -- Un correo = una cuenta en todo autonomIA Lab.
  if exists (select 1 from comun.usuarios where auth_id = v_uid or lower(email) = v_email)
     or exists (select 1 from autonomialab.miembros_autonomialab where auth_id = v_uid) then
    raise exception 'EMAIL_EN_USO';
  end if;
  -- Freno contra altas masivas: como mucho 30 cuentas nuevas por hora en cada negocio.
  if (select count(*) from gymbro.socios_gymbro
       where negocio_id = n.id and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'DEMASIADOS_INTENTOS';
  end if;
  v_nombre := left(btrim(regexp_replace(coalesce(au.raw_user_meta_data ->> 'full_name',
                au.raw_user_meta_data ->> 'name', ''), '[[:cntrl:]]', ' ', 'g')), 60);
  if v_nombre = '' then
    v_nombre := split_part(v_email, '@', 1);
  end if;
  begin
    insert into comun.usuarios (negocio_id, email, name, password_hash, must_change_password, auth_id)
    values (n.id, v_email, v_nombre,
            privado.crypt(gen_random_uuid()::text || gen_random_uuid()::text, privado.gen_salt('bf', 10)),
            false, v_uid)
    returning id into v_id;
  exception when raise_exception then
    if sqlerrm = 'CORREO_EN_USO' then raise exception 'EMAIL_EN_USO'; end if;
    raise;
  end;
  insert into gymbro.socios_gymbro (usuario_id, negocio_id, rol) values (v_id, n.id, 'socio');
  return jsonb_build_object('email', v_email);
end $$;

revoke all on function public.crear_cuenta_google_gymbro(text) from public, anon;
grant execute on function public.crear_cuenta_google_gymbro(text) to authenticated;

commit;
