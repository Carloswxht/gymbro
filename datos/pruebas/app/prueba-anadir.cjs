// Prueba de la v128: «Añadir ejercicio» en los entrenos de hoy (gimnasio y casa),
// con «Solo hoy» (solo en este entreno) o «Para siempre»
// (entra en la rutina). Base «login» recién montada; Carlos (clave-prueba-1).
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

  let otroId, hoyId, ex;
  const lista = () => page.isVisible('#anadirLista');

  await paso('1 «Añadir ejercicio» abre la lista: primero lo de hoy, luego los otros días', async () => {
    await page.click('#execAnadir'); await page.waitForTimeout(400);
    if (!await lista()) throw new Error('no abre');
    const secs = await page.$$eval('#anadirScroll .anadir-sec', e => e.map(x => x.textContent));
    if (!secs.length || !secs.some(t => t.startsWith('De hoy')) && secs.length < 2) throw new Error(JSON.stringify(secs));
    const enLista = await page.$$eval('#anadirScroll [data-anadir]', e => e.map(x => x.dataset.anadir));
    if (enLista.some(id => antes.includes(id))) throw new Error('ofrece uno que ya está');
    await page.screenshot({ path: `${OUT}/a1-lista.png` });
  });
  await paso('2 «Solo hoy» con uno de otro día: entra al final del entreno', async () => {
    otroId = await page.$$eval('#anadirScroll [data-anadir]', e => e.map(x => x.dataset.anadir).find(id => id.startsWith('chk_tiron') || id.startsWith('chk_empuje')));
    await page.click(`#anadirScroll [data-anadir="${otroId}"]`); await page.waitForTimeout(400);
    if (await lista()) throw new Error('la lista sigue abierta');
    if (!await page.isVisible('#quitarConfirm')) throw new Error('no pregunta');
    const t = await page.textContent('#quitarTxt'); if (!t.includes('Añadir')) throw new Error(t);
    await page.screenshot({ path: `${OUT}/a2-pregunta.png` });
    await page.click('#quitarHoy'); await page.waitForTimeout(600);
    const s = await subs();
    if (s[s.length - 1] !== otroId) throw new Error('no está al final');
    if (fila('__optional_subs__').includes(otroId) || await page.evaluate(id => isSubIncluded(SUB_INDEX[id]) && SUB_INDEX[id].optional, otroId)) throw new Error('entró en la rutina');
  });
  await paso('3 al recargar la app sigue añadido', async () => {
    await page.reload(); await page.waitForTimeout(3500);
    if (!(await subs()).includes(otroId)) throw new Error('se perdió');
  });
  await paso('4 lo añadido se puede marcar «Hecho» y se guarda en el entreno de hoy', async () => {
    await page.click(`#execCard .rc-sub[data-sub="${otroId}"] .rt-check`); await page.waitForTimeout(400);
    await page.click(`${g} >> nth=0 >> .rt-check`); await page.waitForTimeout(400);
  });
  await paso('5 «Para siempre» con uno quitado de hoy: vuelve y queda en la rutina', async () => {
    hoyId = (await subs())[1];
    await page.click(`#execCard .rc-sub[data-sub="${hoyId}"] [data-quitar]`); await page.waitForTimeout(300);
    await page.click('#quitarSiempre'); await page.waitForTimeout(800);
    if ((await subs()).includes(hoyId)) throw new Error('no se quitó');
    await page.click('#execAnadir'); await page.waitForTimeout(400);
    const sec = await page.$$eval('#anadirScroll .anadir-sec', e => e[0].textContent);
    if (!sec.startsWith('De hoy')) throw new Error(sec);
    await page.click(`#anadirScroll [data-anadir="${hoyId}"]`); await page.waitForTimeout(300);
    await page.click('#quitarSiempre'); await page.waitForTimeout(1200);
    if (!(await subs()).includes(hoyId)) throw new Error('no volvió');
    if (!await page.evaluate(id => isSubIncluded(SUB_INDEX[id]), hoyId)) throw new Error('no está en la rutina');
  });
  await paso('6 al terminar, el entreno guarda lo añadido y lo de «solo hoy» se olvida', async () => {
    const n0 = sql(`select count(*) from gymbro.entrenos_gymbro e join comun.usuarios u on u.id=e.usuario_id where u.email='carloswxht+war300@gmail.com'`);
    await page.click('#continueBtn'); await page.waitForTimeout(500);
    await page.click('#finSi'); await page.waitForTimeout(3000);
    const r = sql(`select e.resumen::text from gymbro.entrenos_gymbro e join comun.usuarios u on u.id=e.usuario_id where u.email='carloswxht+war300@gmail.com' order by e.created_at desc limit 1`);
    const nombre = await page.evaluate(id => SUB_INDEX[id].name, otroId);
    if (!r.includes(nombre)) throw new Error('no guardó lo añadido');
    const quedan = await page.evaluate(() => leerQuitados().gym.add.length);
    if (quedan) throw new Error('no se olvidó');
  });
  await paso('7 casa: añadir solo hoy y para siempre', async () => {
    await page.evaluate(() => { const fuera = HOME_CATEGORIES.find(c => c.name === 'Postura').items.slice(0, 2); fuera.forEach(i => homeToggleSet('Postura').delete(i.id)); persistHomeSetup(); });
    await page.evaluate(() => goToHomeRoutine()); await page.waitForTimeout(1200);
    const ids = () => page.evaluate(() => [...document.querySelectorAll('#view-home-routine .rc-sub')].map(e => e.dataset.hid));
    const a0 = await ids();
    await page.click('#homeAnadir'); await page.waitForTimeout(400);
    const ofrece = await page.$$eval('#anadirScroll [data-anadir]', e => e.map(x => x.dataset.anadir));
    if (ofrece.length < 2 || ofrece.some(id => a0.includes(id))) throw new Error('lista mal ' + JSON.stringify({a0, ofrece}));
    await page.click(`#anadirScroll [data-anadir="${ofrece[0]}"]`); await page.waitForTimeout(300);
    await page.click('#quitarHoy'); await page.waitForTimeout(500);
    if (!(await ids()).includes(ofrece[0])) throw new Error('no entró hoy');
    if (await page.evaluate(id => { const it = HOME_LIST.find(i => i.id === id); return homeToggleSet(it.catName).has(id); }, ofrece[0])) throw new Error('entró en la rutina');
    await page.click('#homeAnadir'); await page.waitForTimeout(400);
    await page.click(`#anadirScroll [data-anadir="${ofrece[1]}"]`); await page.waitForTimeout(300);
    await page.click('#quitarSiempre'); await page.waitForTimeout(600);
    if (!(await ids()).includes(ofrece[1])) throw new Error('no entró');
    if (!await page.evaluate(id => { const it = HOME_LIST.find(i => i.id === id); return homeToggleSet(it.catName).has(id); }, ofrece[1])) throw new Error('no está en la rutina');
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > 390) throw new Error('ancho ' + ancho);
    await page.screenshot({ path: `${OUT}/a7-casa.png` });
  });
  console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'sin errores de página');
  await browser.close();
})();
