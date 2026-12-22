// Prueba de la v129: entreno empezado otro día y sin terminar (se pregunta:
// guardarlo con la fecha de ese día, seguir con él hoy o ahora no) y
// entreno terminado sin señal (se queda en el móvil y se sube solo después).
// Base «login» recién montada; Carlos (clave-prueba-1).
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { execSync } = require('child_process');
const OUT = process.argv[2], B = 'http://127.0.0.1:8091';
const sql = q => execSync(`psql -h /var/tmp/gympg -p 5445 -U postgres -d login -Atc "${q}"`).toString().trim();
const fila = k => sql(`select coalesce(p.reps,'') from gymbro.progreso_gymbro p join comun.usuarios u on u.id = p.usuario_id where u.email = 'carloswxht+war300@gmail.com' and p.work_key = '${k}'`);
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  let offline = false;
  await ctx.route('https://dorunbacwnkwdatfscri.supabase.co/**', async r => {
    if (offline) return r.abort('internetdisconnected');
    const u = new URL(r.request().url());
    const resp = await fetch(B + u.pathname + u.search, { method: r.request().method(), headers: (h => ({ 'content-type': 'application/json', ...(h.authorization ? { authorization: h.authorization } : {}) }))(r.request().headers()), body: r.request().method() === 'GET' ? undefined : (r.request().postData() || '{}') });
    r.fulfill({ status: resp.status, contentType: 'application/json', body: await resp.text() });
  });
  const page = await ctx.newPage(); const errores = [];
  page.on('pageerror', e => errores.push(e.message));
  const paso = async (n, f) => { try { await f(); console.log('OK  ' + n); } catch (e) { console.log('MAL ' + n + ': ' + e.message.split('\n')[0]); } };
  const g = '#execCard .rc-sub';
  const subs = () => page.evaluate(() => [...document.querySelectorAll('#execCard .rc-sub')].map(e => e.dataset.sub));
  const dialogo = () => page.isVisible('#quitarConfirm');
  const toast = () => page.evaluate(() => (document.querySelector('.toast.show') || {}).textContent || '');

  await page.goto(B + '/?g=war300'); await page.waitForTimeout(1200);
  await page.fill('#authEmail', 'carloswxht+war300@gmail.com'); await page.fill('#authPass', 'clave-prueba-1'); await page.click('#authSubmit'); await page.waitForTimeout(3000);
  if (await page.isVisible('#legalGate')) { await page.check('#legalCheck'); await page.click('#legalAceptar'); await page.waitForTimeout(800); }
  const U = `(select id from comun.usuarios where email='carloswxht+war300@gmail.com')`;
  const nEntrenos = () => Number(sql(`select count(*) from gymbro.entrenos_gymbro where usuario_id=${U}`));
  const hecho = () => sql(`select reps from gymbro.progreso_gymbro where usuario_id=${U} and work_key='__done_today__'`);
  const dia = n => { const d = new Date(Date.now() - n * 86400000); return d.toISOString().slice(0, 10); };
  const moverHecho = f => sql(`update gymbro.progreso_gymbro set reps = jsonb_set(reps::jsonb, '{fecha}', '\\"${f}\\"')::text where usuario_id=${U} and work_key='__done_today__'`);
  const recargar = async () => { await page.evaluate(() => { localStorage.removeItem('war300_exec_nav'); }); await page.reload(); await page.waitForTimeout(3500); };
  const marcar = async k => { for (let i = 0; i < k; i++) { await page.locator(g).nth(i).locator(".rt-check").click({ timeout: 5000 }); await page.waitForTimeout(500); } await page.waitForTimeout(800); };

  await page.evaluate(() => startTodayFromHome()); await page.waitForTimeout(1500);
  await paso('1 los «Hecho» guardan el día en que se empezó', async () => {
    await marcar(2);
    const h = JSON.parse(hecho());
    if (h.ids.length !== 2 || !h.fecha) throw new Error(hecho());
  });
  let n0;
  await paso('2 al abrir otro día pregunta, y «Guardarlo con fecha…» lo guarda con ese día', async () => {
    moverHecho(dia(2)); n0 = nEntrenos();
    await recargar();
    if (!await dialogo()) throw new Error('no pregunta');
    const t = await page.textContent('#quitarTxt'); if (!t.includes('sin terminar')) throw new Error(t);
    const b = await page.textContent('#quitarHoyB'); if (!b.startsWith('Guardarlo con fecha del')) throw new Error(b);
    await page.screenshot({ path: `${OUT}/p2-pregunta.png` });
    await page.click('#quitarHoy'); await page.waitForTimeout(2000);
    if (nEntrenos() !== n0 + 1) throw new Error('no guardó');
    const r = sql(`select fecha || ' ' || jsonb_array_length(resumen::jsonb) from gymbro.entrenos_gymbro where usuario_id=${U} order by created_at desc limit 1`);
    if (r !== dia(2) + ' 2') throw new Error(r);
    if (JSON.parse(hecho()).ids.length) throw new Error('no borró los Hecho');
    const ver = await toast(); if (!ver.includes('guardado')) throw new Error('toast ' + ver);
  });
  await paso('3 al volver a abrir ya no pregunta', async () => {
    await recargar();
    if (await dialogo()) throw new Error('vuelve a preguntar');
  });
  await paso('4 «Ahora no» no guarda y vuelve a preguntar la próxima vez', async () => {
    await page.evaluate(() => startTodayFromHome()); await page.waitForTimeout(1500);
    await marcar(1); moverHecho(dia(1)); n0 = nEntrenos();
    await recargar();
    if (!await dialogo()) throw new Error('no pregunta');
    await page.click('#quitarNo'); await page.waitForTimeout(800);
    if (nEntrenos() !== n0) throw new Error('guardó');
    await recargar();
    if (!await dialogo()) throw new Error('no vuelve a preguntar');
  });
  await paso('5 «Seguir con él hoy»: no guarda, pasa a hoy y sigue con lo hecho', async () => {
    await page.click('#quitarSiempre'); await page.waitForTimeout(1200);
    if (nEntrenos() !== n0) throw new Error('guardó');
    const h = JSON.parse(hecho());
    if (h.fecha !== dia(0) && h.fecha !== new Date().toLocaleDateString('sv')) throw new Error(hecho());
    await recargar();
    if (await dialogo()) throw new Error('vuelve a preguntar');
    await page.evaluate(() => startTodayFromHome()); await page.waitForTimeout(1500);
    const hechos = await page.locator(`${g}.done`).count();
    if (hechos !== 1) throw new Error('hechos ' + hechos);
  });
  await paso('6 terminar sin señal: avisa, queda en el móvil y no se pierde', async () => {
    n0 = nEntrenos();
    offline = true;
    await page.click('#continueBtn'); await page.waitForTimeout(500);
    await page.click('#finSi');
    let t = '';
    for (let i = 0; i < 30 && !t.includes('Sin conexión'); i++) { await page.waitForTimeout(100); t = await page.evaluate(() => [...document.querySelectorAll('.toast')].map(e => e.textContent).join(' | ')); }
    await page.waitForTimeout(1500);
    if (!t.includes('Sin conexión')) throw new Error('toast ' + t + ' pend ' + await page.evaluate(() => leerPendientes().length) + ' vista ' + await page.evaluate(() => currentView + sessionEnded));
    const p = await page.evaluate(() => leerPendientes().length);
    if (p !== 1) throw new Error('pendientes ' + p);
    if (nEntrenos() !== n0) throw new Error('subió sin señal');
    await page.screenshot({ path: `${OUT}/p6-sin-senal.png` });
  });
  await paso('7 al volver la señal se sube solo y se borran los «Hecho»', async () => {
    offline = false;
    await page.evaluate(() => window.dispatchEvent(new Event('online'))); await page.waitForTimeout(2500);
    if (nEntrenos() !== n0 + 1) throw new Error('no subió');
    if (await page.evaluate(() => leerPendientes().length)) throw new Error('sigue pendiente');
    if (JSON.parse(hecho()).ids.length) throw new Error('quedan Hecho');
    await recargar();
    if (await dialogo()) throw new Error('pregunta');
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > 390) throw new Error('ancho ' + ancho);
  });
  console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'sin errores de página');
  await browser.close();
})();
