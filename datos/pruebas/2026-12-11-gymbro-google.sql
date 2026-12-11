-- Pruebas de crear_cuenta_google_gymbro (v122, entrar con Google). Base local
-- «login» recién montada. En una transacción que se deshace al final.
-- «Entrar con Google» = una cuenta de auth.users con el proveedor google y el
-- correo verificado, como la deja Supabase; «entrar como» = poner su sub.
\set ON_ERROR_STOP 0
\set ON_ERROR_ROLLBACK on
begin;
reset role;
create temp table g (quien text primary key, id uuid);
grant select on g to authenticated, anon;
-- Cuentas de Supabase hechas con Google (ninguna tiene aún cuenta de Gymbro).
insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', e, c,
       jsonb_build_object('provider', p, 'providers', jsonb_build_array(p)), m, now(), now()
  from (values ('ana@gmail.test', now(), 'google', '{"full_name":"Ana García"}'::jsonb),
               ('sinverificar@gmail.test', null, 'google', '{}'::jsonb),
               ('correo@gmail.test', now(), 'email', '{}'::jsonb),
               ('otra@gmail.test', now(), 'google', '{}'::jsonb)) v(e, c, p, m);
insert into g select split_part(email, '@', 1), id from auth.users where email like '%@gmail.test';
-- Una persona de la web de autonomIA Lab (miembro) que entra con Google.
insert into g select 'miembro', id from auth.users where email = 'otra@gmail.test';
insert into autonomialab.miembros_autonomialab (auth_id) select id from g where quien = 'miembro';
select auth_id as carlos from comun.usuarios where email = 'carloswxht+war300@gmail.com' \gset
select auth_id as bar from comun.usuarios where email = 'camarero@ejemplo.test' \gset
create or replace function pg_temp.como(q text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', (select id from g where quien = q), 'role', 'authenticated')::text, true); $$;

\echo '1. sin sesión (anon): permiso denegado'
set local role anon;
select crear_cuenta_google_gymbro('war300');
reset role;

\echo '2. Ana (Google, nueva) en War300: se crea; yo_gymbro la ve como socia con su nombre de Google'
select pg_temp.como('ana');
set local role authenticated;
select crear_cuenta_google_gymbro('war300') ->> 'email' as creada;
select y->>'email' email, y->>'rol' rol, y->'negocio'->>'slug' gimnasio from (select yo_gymbro() y) t;
reset role;
select u.name, u.auth_id = (select id from g where quien = 'ana') as misma_cuenta_supabase, u.must_change_password
  from comun.usuarios u where u.email = 'ana@gmail.test';
select (select count(*) from auth.users where lower(email) = 'ana@gmail.test') as cuentas_supabase_de_ana;

\echo '3. Ana otra vez (o en otro gimnasio): EMAIL_EN_USO (x2)'
set local role authenticated;
select crear_cuenta_google_gymbro('war300');
select crear_cuenta_google_gymbro('gym-luna');
reset role;

\echo '4. gimnasio sin registro libre: REGISTRO_CERRADO'
select pg_temp.como('sinverificar');
set local role authenticated;
select crear_cuenta_google_gymbro('gym-sin');
\echo '5. correo sin verificar: SESION_CADUCADA'
select crear_cuenta_google_gymbro('war300');
reset role;

\echo '6. cuenta de correo y contraseña (no Google) sin cuenta de Gymbro: SESION_CADUCADA'
select pg_temp.como('correo');
set local role authenticated;
select crear_cuenta_google_gymbro('war300');
reset role;

\echo '7. un miembro de la web de autonomIA Lab: EMAIL_EN_USO'
select pg_temp.como('miembro');
set local role authenticated;
select crear_cuenta_google_gymbro('war300');
reset role;

\echo '8. Carlos sin Google: SESION_CADUCADA; un camarero de un bar que entra con Google: EMAIL_EN_USO'
select set_config('request.jwt.claims', json_build_object('sub', :'carlos', 'role', 'authenticated')::text, true) is not null;
set local role authenticated;
select crear_cuenta_google_gymbro('war300');
reset role;
update auth.users set raw_app_meta_data = '{"provider":"email","providers":["email","google"]}' where id = :'bar';
select set_config('request.jwt.claims', json_build_object('sub', :'bar', 'role', 'authenticated')::text, true) is not null;
set local role authenticated;
select crear_cuenta_google_gymbro('war300');
reset role;

\echo '9. gimnasio que no existe: NEGOCIO_NO_VALIDO'
select pg_temp.como('ana');
set local role authenticated;
select crear_cuenta_google_gymbro('no-existe');
reset role;

\echo '10. Carlos entra con Google: Supabase une Google a su cuenta (misma id) y todo sigue igual'
update auth.users set raw_app_meta_data = '{"provider":"email","providers":["email","google"]}' where id = :'carlos';
select set_config('request.jwt.claims', json_build_object('sub', :'carlos', 'role', 'authenticated')::text, true) is not null;
set local role authenticated;
select y->>'email' email, y->'negocio'->>'slug' gimnasio, jsonb_array_length(mis_entrenos_gymbro()) entrenos from (select yo_gymbro() y) t;
reset role;
rollback;
