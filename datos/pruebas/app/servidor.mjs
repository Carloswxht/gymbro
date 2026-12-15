// Supabase simulado: sirve la web y responde /rest/v1/rpc/* con la base local.
// v107: imita también el login de Supabase (/auth/v1: entrar, renovar, salir,
// quién soy y cambiar la contraseña) con auth.users de la base local; una
// llamada con «Authorization: Bearer <sesión>» va como «authenticated» con su
// sub, como en Supabase (auth.uid()); sin sesión, como «anon».
// v108: también «¿Has olvidado tu contraseña?» de Supabase (/auth/v1/recover y
// /auth/v1/verify): en vez de mandar el correo (Edge Function común
// «enviar-correo») guarda en /__ultimo_enlace el enlace que llevaría su botón
// y la imagen que daría public.marca_correo.
// Base: PGDATABASE (por defecto «prueba»; la del login es «login»).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import pg from 'pg';
const RAIZ = process.argv[2], PUERTO = 8091;
let ultimoEnlace = null, googleElegida = null, googleEncendido = false;
const pool = new pg.Pool({ host: process.env.PGHOST, port: 5445, user: 'postgres', database: process.env.PGDATABASE || 'prueba' }); pool.on('error', e => console.error('pool', e.message));
const tipos = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.png':'image/png', '.mp4':'video/mp4', '.css':'text/css', '.woff2':'font/woff2' };

// Sesiones de Supabase imitadas (JWT HS256 con un secreto local).
const SECRETO = 'secreto-local-de-pruebas';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const firmar = datos => { const c = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64(datos); return c + '.' + crypto.createHmac('sha256', SECRETO).update(c).digest('base64url'); };
function leerJwt(t){
  const [a, b, f] = String(t || '').split('.');
  if (!f || crypto.createHmac('sha256', SECRETO).update(a + '.' + b).digest('base64url') !== f) return null;
  const d = JSON.parse(Buffer.from(b, 'base64url').toString());
  return d.exp > Date.now() / 1000 ? d : null;
}
const renovaciones = new Map(); // refresh_token -> id de la cuenta
const enlaces = new Map();      // token_hash de recuperar -> { id, hasta }
// Como montarEnlace de la Edge Function «enviar-correo» (AutonomIA-Lab).
function montarEnlace(destino, hash, tipo){
  const [sinAncla] = (destino || 'https://autonomialab.es/auth/confirmar/').split('#');
  return `${sinAncla}${sinAncla.includes('?') ? '&' : '?'}token_hash=${encodeURIComponent(hash)}&type=${encodeURIComponent(tipo)}`;
}
const DURACION = Number(process.env.SESION_SEGUNDOS || 3600);
function sesion(u){
  const ahora = Math.floor(Date.now() / 1000), refresh = crypto.randomBytes(16).toString('hex');
  renovaciones.set(refresh, u.id);
  return { access_token: firmar({ sub: u.id, role: 'authenticated', aud: 'authenticated', email: u.email, exp: ahora + DURACION }),
           token_type: 'bearer', expires_in: DURACION, expires_at: ahora + DURACION, refresh_token: refresh, user: usuario(u) };
}
const usuario = u => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, app_metadata: { provider: 'email' }, user_metadata: {}, created_at: u.created_at });
const json = (res, st, o) => { res.writeHead(st, { 'content-type': 'application/json' }); res.end(o === undefined ? '' : JSON.stringify(o)); };
const malAuth = (res, st, code, msg) => json(res, st, { code: st, error_code: code, msg });

async function auth(req, res, url, body){
  const cli = await pool.connect();
  try {
    const q = (s, v) => cli.query(s, v).then(r => r.rows);
    const bearer = (req.headers.authorization || '').replace(/^Bearer /i, '');
    if (url.pathname === '/auth/v1/token') {
      const tipo = url.searchParams.get('grant_type') || (body.password ? 'password' : 'refresh_token');
      let u;
      if (tipo === 'password') {
        [u] = await q(`select id, email, encrypted_password, banned_until, created_at from auth.users where lower(email) = lower($1)`, [String(body.email || '').trim()]);
        if (!u || !u.encrypted_password || (await q('select extensions.crypt($1, $2) = $2 as ok', [body.password || '', u.encrypted_password]))[0].ok !== true)
          return malAuth(res, 400, 'invalid_credentials', 'Invalid login credentials');
      } else {
        const id = renovaciones.get(body.refresh_token);
        if (!id) return malAuth(res, 400, 'refresh_token_not_found', 'Invalid Refresh Token: Refresh Token Not Found');
        renovaciones.delete(body.refresh_token);
        [u] = await q('select id, email, banned_until, created_at from auth.users where id = $1', [id]);
      }
      if (u.banned_until && new Date(u.banned_until) > new Date()) return malAuth(res, 400, 'user_banned', 'User is banned');
      await q('update auth.users set last_sign_in_at = now() where id = $1', [u.id]);
      return json(res, 200, sesion(u));
    }
    if (url.pathname === '/auth/v1/recover') {
      const [u] = await q('select id from auth.users where lower(email) = lower($1)', [String(body.email || '').trim()]);
      if (u) {
        for (const [h, e] of enlaces) if (e.id === u.id) enlaces.delete(h); // el anterior deja de valer
        const hash = crypto.randomBytes(20).toString('hex');
        enlaces.set(hash, { id: u.id, hasta: Date.now() + 3600e3 });
        await q('set role service_role');
        const [m] = await q('select public.marca_correo($1) as m', [u.id]);
        await q('reset role');
        ultimoEnlace = { tipo: 'recovery', enlace: montarEnlace(url.searchParams.get('redirect_to'), hash, 'recovery'), marca: m.m };
      }
      return json(res, 200, {});
    }
    if (url.pathname === '/auth/v1/verify' && req.method === 'POST') {
      const e = enlaces.get(body.token_hash);
      enlaces.delete(body.token_hash);
      if (!e || e.hasta < Date.now() || body.type !== 'recovery') return malAuth(res, 403, 'otp_expired', 'Email link is invalid or has expired');
      const [u] = await q('select id, email, banned_until, created_at from auth.users where id = $1', [e.id]);
      if (u.banned_until && new Date(u.banned_until) > new Date()) return malAuth(res, 400, 'user_banned', 'User is banned');
      return json(res, 200, sesion(u));
    }
    // v122 — «Continuar con Google» imitado. /auth/v1/settings dice si Google
    // está encendido (apagado hasta la primera llamada a /__google; ?apagar=1 lo
    // vuelve a apagar). /__google?email=…&nombre=… elige
    // la cuenta de Google que «escogerá» la persona (o ?cancelar=1); al ir a
    // /auth/v1/authorize, como Supabase: une Google a la cuenta con ese correo
    // si ya existe (misma id) o crea una cuenta nueva de Google, y vuelve a
    // redirect_to con #access_token=…&refresh_token=… (o #error=…).
    if (url.pathname === '/auth/v1/settings') return json(res, 200, { external: { email: true, google: googleEncendido } });
    if (url.pathname === '/auth/v1/authorize') {
      const destino = url.searchParams.get('redirect_to') || '/';
      const ir = ancla => { res.writeHead(302, { location: destino.split('#')[0] + '#' + ancla }); res.end(); };
      if (url.searchParams.get('provider') !== 'google' || !googleEncendido) return ir('error=validation_failed&error_description=Unsupported+provider');
      if (!googleElegida || googleElegida.cancelar) return ir('error=access_denied&error_description=The+user+denied+access');
      let [u] = await q('select id, email, banned_until, created_at from auth.users where lower(email) = lower($1)', [googleElegida.email]);
      if (u) await q(`update auth.users set raw_app_meta_data = jsonb_set(raw_app_meta_data, '{providers}', (select to_jsonb(array(select distinct x from jsonb_array_elements_text(coalesce(raw_app_meta_data->'providers','[]')||'["google"]') x)))) where id = $1`, [u.id]);
      else [u] = await q(`insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
          values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', lower($1), now(),
                  '{"provider":"google","providers":["google"]}', jsonb_build_object('full_name', $2::text), now(), now())
          returning id, email, banned_until, created_at`, [googleElegida.email, googleElegida.nombre || '']);
      if (u.banned_until && new Date(u.banned_until) > new Date()) return ir('error=access_denied&error_code=user_banned&error_description=User+is+banned');
      const s = sesion(u);
      return ir(new URLSearchParams({ access_token: s.access_token, expires_at: s.expires_at, expires_in: s.expires_in, refresh_token: s.refresh_token, token_type: 'bearer', provider_token: 'x' }).toString());
    }
    const d = leerJwt(bearer);
    if (url.pathname === '/auth/v1/logout') return json(res, 204);
    if (!d) return malAuth(res, 401, 'bad_jwt', 'invalid JWT');
    if (url.pathname === '/auth/v1/user' && req.method === 'GET') {
      const [u] = await q('select id, email, created_at from auth.users where id = $1', [d.sub]);
      return json(res, 200, usuario(u));
    }
    if (url.pathname === '/auth/v1/user' && req.method === 'PUT') {
      if (body.password && (await q('select extensions.crypt($1, encrypted_password) = encrypted_password as igual from auth.users where id = $2', [body.password, d.sub]))[0].igual)
        return malAuth(res, 422, 'same_password', 'New password should be different from the old password.');
      if (body.password) await q(`update auth.users set encrypted_password = extensions.crypt($1, extensions.gen_salt('bf', 4)), updated_at = now() where id = $2`, [body.password, d.sub]);
      const [u] = await q('select id, email, created_at from auth.users where id = $1', [d.sub]);
      return json(res, 200, usuario(u));
    }
    return malAuth(res, 404, 'not_found', 'no imitado');
  } catch (e) { console.error(e.message); return malAuth(res, 500, 'error', e.message); } finally { cli.release(); }
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let body = ''; for await (const c of req) body += c;
  if (url.pathname.startsWith('/auth/v1/')) return auth(req, res, url, body ? JSON.parse(body) : {});
  const m = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/);
  if (m && req.method === 'POST') {
    const args = body ? JSON.parse(body) : {};
    const ks = Object.keys(args);
    const vals = ks.map(k => args[k] !== null && typeof args[k] === 'object' ? JSON.stringify(args[k]) : args[k]);
    const jwt = leerJwt((req.headers.authorization || '').replace(/^Bearer /i, ''));
    const cli = await pool.connect();
    try {
      await cli.query('begin');
      if (jwt) {
        await cli.query('set local role authenticated');
        await cli.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: jwt.sub, role: 'authenticated' })]);
      } else await cli.query('set local role anon');
      const r = await cli.query(`select to_jsonb(public.${m[1]}(${ks.map((k, i) => `${k} => $${i + 1}`).join(',')})) as r`, vals);
      await cli.query('commit');
      res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(r.rows[0].r));
    } catch (e) {
      await cli.query('rollback').catch(()=>{});
      res.writeHead(400, { 'content-type': 'application/json' }); res.end(JSON.stringify({ message: e.message }));
    } finally { cli.release(); }
    return;
  }
  // Imita la Edge Function de recuperar contraseña: crea el enlace como el servidor
  // (service_role) y en vez de mandar el correo lo guarda para la prueba.
  if (url.pathname === '/functions/v1/recuperar-contrasena-gymbro' && req.method === 'POST') {
    const cli = await pool.connect();
    try {
      await cli.query('set role service_role');
      const b = JSON.parse(body);
      let r = await cli.query(`select public.${b.bienvenida ? 'bienvenida_crear_gymbro' : 'recuperar_crear_gymbro'}($1) as e`, [b.email]);
      if (!r.rows[0].e && b.bienvenida) r = await cli.query('select public.recuperar_crear_gymbro($1) as e', [b.email]);
      ultimoEnlace = r.rows[0].e;
    } catch (e) { console.error(e.message); } finally { await cli.query('reset role').catch(()=>{}); cli.release(); }
    res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"ok":true}'); return;
  }
  if (url.pathname === '/__google') { googleEncendido = !url.searchParams.get('apagar'); googleElegida = Object.fromEntries(url.searchParams); res.writeHead(200); res.end('ok'); return; }
  if (url.pathname === '/__ultimo_enlace') { res.writeHead(200); res.end(JSON.stringify(ultimoEnlace)); return; }
  let f = path.join(RAIZ, url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname);
  if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(PUERTO, () => console.log('listo ' + PUERTO));
