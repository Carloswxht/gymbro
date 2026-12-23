-- =====================================================================
-- Gymbro · colores de los correos con los 3 temas nuevos (23 dic 2026, v130)
-- =====================================================================
-- Carlos: la app pasa a tener solo 3 temas: Negro (theme-dark), Blanco
-- (theme-light) y Azul noche (theme-azul). public.marca_correo_gymbro
-- (ver 2026-10-23-gymbro-marca-correo.sql) lleva ahora esos colores; un
-- tema que ya no existe sale como Negro, igual que en la app.
-- Solo la llama service_role. Sin DELETE ni DROP; se puede repetir.
-- =====================================================================

begin;

create or replace function public.marca_correo_gymbro(p_negocio integer)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  with a as (
    select coalesce(x.aspecto, '{}'::jsonb) as aspecto, x.logo
      from gymbro.ajustes_gymbro x where x.negocio_id = p_negocio
  ), t(tema, fondo, acento) as (values
    -- v130: la app solo tiene estos 3 temas; uno que ya no existe = Negro.
    ('theme-dark', '#0D0F12', '#FF8A3D'), ('theme-light', '#FFFFFF', '#D9530A'),
    ('theme-azul', '#0B1524', '#FFA24C')
  ), c as (
    -- Sin fila de ajustes, sin tema o con uno que ya no existe: Negro (theme-dark), como la app.
    select case when a.aspecto->>'tema' = 'propio' then a.aspecto->'colores'->>'ink'
                else coalesce(t.fondo, '#0D0F12') end as fondo,
           case when a.aspecto->>'tema' = 'propio' then a.aspecto->'colores'->>'day1'
                else coalesce(t.acento, '#FF8A3D') end as acento,
           a.logo
      from (select 1) uno
      left join a on true
      left join t on t.tema = a.aspecto->>'tema'
  )
  select jsonb_strip_nulls(jsonb_build_object(
    'logo', case
      when c.logo is null or btrim(c.logo) = '' then 'https://gymbro.autonomialab.es/icons/gymbro-512.png'
      when c.logo ~ '^/[A-Za-z0-9/._-]+$' then 'https://gymbro.autonomialab.es' || c.logo
      when c.logo ~ '^https://' then c.logo
    end,
    'fondo',  case when c.fondo  ~ '^#[0-9A-Fa-f]{6}$' then upper(c.fondo)  end,
    'acento', case when c.acento ~ '^#[0-9A-Fa-f]{6}$' then upper(c.acento) end))
  from c
  where exists (select 1 from comun.negocios n where n.id = p_negocio and n.tipo = 'gymbro');
$$;

revoke all on function public.marca_correo_gymbro(integer) from public, anon, authenticated;
grant execute on function public.marca_correo_gymbro(integer) to service_role;

commit;
