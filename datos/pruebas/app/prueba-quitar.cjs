// Prueba de la v127: «Quitar» en los entrenos de hoy (gimnasio y casa),
// con «Solo hoy» (vuelve a salir el próximo entreno) o «Para siempre»
// (sale de la rutina). Base «login» recién montada; Carlos (clave-prueba-1).
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { execSync } = require('child_process');
const OUT = process.argv[2], B = 'http://127.0.0.1:8091';
const sql = q => execSync(`psql -h /var/tmp/gympg -p 5445 -U postgres -d login -Atc "${q}"`).toString().trim();
const fila = k => sql(`select coalesce(p.reps,'') from gymbro.progreso_gymbro p join comun.usuarios u on u.id = p.usuario_id where u.email = 'carloswxht+war300@gmail.com' and p.work_key = '${k}'`);
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.route('https://dorunbacwnkwdatfscri.supabase.co/**', async r => {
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
  await page.evaluate(() => startTodayFromHome()); await page.waitForTimeout(1500);
  const antes = await subs();
  let hoyId, siempreId;

  await paso('1 cada ejercicio de hoy tiene «Quitar» y abre la ventana con las dos opciones', async () => {
    if (antes.length < 4) throw new Error('pocos ejercicios: ' + antes.length);
    if ((await page.locator(`${g} [data-quitar]`).count()) !== antes.length) throw new Error('falta Quitar');
    await page.click(`${g} >> nth=0 >> [data-quitar]`); await page.waitForTimeout(300);
    if (!await dialogo()) throw new Error('no sale la ventana');
    if (!await page.isVisible('#quitarHoy') || !await page.isVisible('#quitarSiempre')) throw new Error('faltan opciones');
    await page.screenshot({ path: `${OUT}/q1-ventana.png` });
  });
  await paso('2 «Cancelar» no quita nada', async () => {
    await page.click('#quitarNo'); await page.waitForTimeout(300);
    if (await dialogo() || (await subs()).length !== antes.length) throw new Error('mal');
  });
  await paso('3 «Solo hoy»: sale del entreno y no de la rutina', async () => {
    hoyId = antes[0];
    await page.click(`${g} >> nth=0 >> [data-quitar]`); await page.waitForTimeout(300);
    await page.click('#quitarHoy'); await page.waitForTimeout(600);
    const ahora = await subs();
    if (ahora.includes(hoyId) || ahora.length !== antes.length - 1) throw new Error(JSON.stringify(ahora));
    if (fila('__excluded_subs__').includes(hoyId)) throw new Error('se quitó de la rutina');
    if (!(await toast()).includes('solo hoy')) throw new Error('aviso');
  });
  await paso('4 al recargar la app sigue quitado', async () => {
    await page.reload(); await page.waitForTimeout(3500);
    const ahora = await subs();
    if (!ahora.length) throw new Error('no volvió al entreno');
    if (ahora.includes(hoyId)) throw new Error('volvió a salir');
  });
  await paso('5 «Para siempre»: sale del entreno y de la rutina', async () => {
    siempreId = (await subs())[0];
    await page.click(`${g} >> nth=0 >> [data-quitar]`); await page.waitForTimeout(300);
    await page.click('#quitarSiempre'); await page.waitForTimeout(1500);
    if ((await subs()).includes(siempreId)) throw new Error('sigue en el entreno');
    const ex = fila('__excluded_subs__') + fila('__optional_subs__');
    const inc = await page.evaluate(id => isSubIncluded(SUB_INDEX[id]), siempreId);
    if (inc) throw new Error('sigue en la rutina');
    if (!fila('__excluded_subs__').includes(siempreId) && fila('__optional_subs__').includes(siempreId)) throw new Error('no guardado: ' + ex);
  });
  await paso('6 lo «Hecho» no se puede quitar', async () => {
    await page.click(`${g} >> nth=0 >> .rt-check`); await page.waitForTimeout(400);
    const n = (await subs()).length;
    await page.click(`${g} >> nth=0 >> [data-quitar]`, { force: true }); await page.waitForTimeout(300);
    if (await dialogo()) throw new Error('salió la ventana');
    if ((await subs()).length !== n) throw new Error('se quitó');
  });
  await paso('7 al terminar, lo de «solo hoy» vuelve el próximo día de ese tipo', async () => {
    await page.click('#continueBtn'); await page.waitForTimeout(500);
    await page.click('#finSi'); await page.waitForTimeout(3000);
    const r = await page.evaluate(id => { const a = execList[0].accent; return { fuera: [...quitadosGym(a)], dentro: isSubIncluded(SUB_INDEX[id]) }; }, hoyId);
    if (r.fuera.length || !r.dentro) throw new Error(JSON.stringify(r));
  });
  await paso('8 casa: «Solo hoy» y «Para siempre»; el cardio solo «Solo hoy»', async () => {
    await page.evaluate(() => goToHomeRoutine()); await page.waitForTimeout(1200);
    const c = '#view-home-routine .rc-sub';
    const ids = () => page.evaluate(() => [...document.querySelectorAll('#view-home-routine .rc-sub')].map(e => e.dataset.hid));
    const a0 = await ids();
    await page.click(`${c} >> nth=0 >> [data-hquitar]`); await page.waitForTimeout(300);
    if (await page.isVisible('#quitarSiempre')) throw new Error('el cardio deja «Para siempre»');
    await page.click('#quitarHoy'); await page.waitForTimeout(500);
    const a1 = await ids();
    if (a1.includes(a0[0])) throw new Error('cardio sigue');
    await page.click(`${c} >> nth=0 >> [data-hquitar]`); await page.waitForTimeout(300);
    await page.click('#quitarSiempre'); await page.waitForTimeout(800);
    const a2 = await ids();
    if (a2.includes(a1[0])) throw new Error('sigue');
    const dentro = await page.evaluate(id => { const it = HOME_LIST.find(i => i.id === id); return homeToggleSet(it.catName).has(id); }, a1[0]);
    if (dentro) throw new Error('sigue en la rutina de casa');
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > 390) throw new Error('ancho ' + ancho);
    await page.screenshot({ path: `${OUT}/q2-casa.png` });
  });
  console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'sin errores de página');
  await browser.close();
})();
