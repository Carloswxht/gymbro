// Prueba de la v131: Progreso → «Calendario» por músculo y por ejercicio.
// Base «login» recién montada; Carlos (clave-prueba-1). Pone sus entrenos en
// los días 1, 2 y 3 de este mes y uno del mes anterior (lanzar a partir del 4).
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { execSync } = require('child_process');
const OUT = process.argv[2], B = 'http://127.0.0.1:8091';
const sql = q => execSync(`psql -h /var/tmp/gympg -p 5445 -U postgres -d login -Atc "${q}"`).toString().trim();
const pad = n => String(n).padStart(2, '0');
const hoy = new Date();
const ym = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const esteMes = ym(hoy);
const ant = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 10);
const U = `(select id from comun.usuarios where email='carloswxht+war300@gmail.com')`;
const N = `(select id from comun.negocios where slug='war300')`;
const it = (m, e) => `{\\"muscleName\\":\\"${m}\\",\\"subName\\":\\"Sub\\",\\"exName\\":\\"${e}\\",\\"series\\":\\"3\\",\\"reps\\":\\"10\\",\\"peso\\":50}`;
const ins = (f, dia, tipo, items) => sql(`insert into gymbro.entrenos_gymbro(negocio_id,usuario_id,fecha,resumen,dia,tipo) values (${N},${U},'${f}','[${items.join(',')}]'::jsonb,${dia},'${tipo}')`);
sql(`delete from gymbro.entrenos_gymbro where usuario_id=${U}`);
ins(`${ym(ant)}-10`, 2, 'gym', [it('Cuádriceps', 'Sentadilla')]);
ins(`${esteMes}-01`, 2, 'gym', [it('Cuádriceps', 'Sentadilla'), it('Glúteo', 'Hip thrust')]);
ins(`${esteMes}-02`, 1, 'gym', [it('Pecho', 'Press banca')]);
ins(`${esteMes}-02`, 'null', 'casa', [it('Postura', 'Plancha')]);
ins(`${esteMes}-03`, 2, 'gym', [it('Cuádriceps', 'Prensa'), it('Pantorrilla', 'Elevación de talones de pie')]);
ins(`${ym(ant)}-12`, 2, 'gym', [it('Gemelo', 'Elevación de talones de pie')]);  // nombre viejo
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
  const hechos = () => page.$$eval('.cal-d.hecho', l => l.map(e => e.dataset.f.slice(8)));

  await page.goto(B + '/?g=war300'); await page.waitForTimeout(1200);
  await page.fill('#authEmail', 'carloswxht+war300@gmail.com'); await page.fill('#authPass', 'clave-prueba-1'); await page.click('#authSubmit'); await page.waitForTimeout(3000);
  if (await page.isVisible('#legalGate')) { await page.check('#legalCheck'); await page.click('#legalAceptar'); await page.waitForTimeout(800); }
  await page.evaluate(() => goToStats()); await page.waitForTimeout(500);
  await page.click('#statsCalBtn'); await page.waitForTimeout(1500);

  await paso('1 «Todo» igual que antes: 3 días entrenados y días sin entrenar en rojo', async () => {
    const h = await hechos(); if (h.join() !== '01,02,03') throw new Error(h.join());
    if (!(await page.$$('.cal-d.falta')).length && hoy.getDate() > 4) throw new Error('sin días que faltan');
  });
  await paso('2 «Por músculo»: músculos con las veces de este mes (Cuádriceps 2 primero)', async () => {
    await page.click('#calModos [data-modo="musculo"]'); await page.waitForTimeout(300);
    const chips = await page.$$eval('.cal-chip', l => l.map(e => e.textContent.trim()));
    if (chips[0] !== 'Cuádriceps2') throw new Error(chips.join('|'));
    if (chips.some(c => c.startsWith('Postura'))) throw new Error('sale lo de casa');
    if ((await hechos()).join() !== '01,02,03') throw new Error('sin elegir debe verse como «Todo»');
    await page.screenshot({ path: `${OUT}/calm1-musculos.png`, fullPage: true });
  });
  await paso('3 elegir Cuádriceps: solo sus días, 2 este mes, 3 en total, última vez', async () => {
    await page.click('.cal-chip[data-musculo="Cuádriceps"]'); await page.waitForTimeout(300);
    const h = await hechos(); if (h.join() !== '01,03') throw new Error(h.join());
    if ((await page.$$('.cal-d.otro')).length !== 1) throw new Error('el día 2 debía salir como «otra cosa»');
    if ((await page.$$('.cal-d.falta')).length) throw new Error('días en rojo');
    const r = (await page.textContent('#calResumen')).replace(/\s+/g, ' ');
    if (!r.includes('2veces este mes') || !r.includes('3veces en total') || !r.includes('Última vez')) throw new Error(r);
    await page.screenshot({ path: `${OUT}/calm2-cuadriceps.png`, fullPage: true });
  });
  await paso('4 tocar el día 1: solo lo de Cuádriceps', async () => {
    await page.click(`.cal-d[data-f="${esteMes}-01"]`); await page.waitForTimeout(300);
    const t = await page.textContent('#calDetalle');
    if (!t.includes('Sentadilla') || t.includes('Hip thrust')) throw new Error(t);
  });
  await paso('5 tocar otra vez Cuádriceps: vuelve a ver todos los días', async () => {
    await page.click('.cal-chip[data-musculo="Cuádriceps"]'); await page.waitForTimeout(300);
    if ((await hechos()).join() !== '01,02,03') throw new Error((await hechos()).join());
    if (await page.$('.cal-chip.on')) throw new Error('sigue elegido');
  });
  await paso('6 mes anterior: Cuádriceps 1 vez allí', async () => {
    await page.click('#calPrev'); await page.waitForTimeout(300);
    const chips = await page.$$eval('.cal-chip', l => l.map(e => e.textContent.trim()));
    if (!chips.includes('Cuádriceps1') || !chips.includes('Pecho0')) throw new Error(chips.join('|'));
    await page.click('#calNext'); await page.waitForTimeout(300);
  });
  await paso('7 «Por ejercicio»: elegir Sentadilla → días 1, 2 en total', async () => {
    await page.click('#calModos [data-modo="ejercicio"]'); await page.waitForTimeout(300);
    await page.selectOption('#calEjercicio', 'Sentadilla'); await page.waitForTimeout(300);
    const h = await hechos(); if (h.join() !== '01') throw new Error(h.join());
    const r = (await page.textContent('#calResumen')).replace(/\s+/g, ' ');
    if (!r.includes('1vez este mes') || !r.includes('2veces en total')) throw new Error(r);
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > 390) throw new Error('ancho ' + ancho);
    await page.screenshot({ path: `${OUT}/calm3-ejercicio.png`, fullPage: true });
  });
  await paso('7b «Gemelo» (nombre viejo) cuenta como «Pantorrilla (gemelos)»', async () => {
    await page.click('#calModos [data-modo="musculo"]'); await page.waitForTimeout(300);
    const chips = await page.$$eval('.cal-chip', l => l.map(e => e.textContent.trim()));
    if (chips.some(c => c.startsWith('Gemelo'))) throw new Error('sale «Gemelo» aparte: ' + chips.join('|'));
    if (!chips.includes('Pantorrilla (gemelos)1')) throw new Error(chips.join('|'));
    await page.click('.cal-chip[data-musculo="Pantorrilla"]'); await page.waitForTimeout(300);
    const r = (await page.textContent('#calResumen')).replace(/\s+/g, ' ');
    if (!r.includes('1vez este mes') || !r.includes('2veces en total')) throw new Error(r);
  });
  await paso('8 volver a «Todo»: como al principio', async () => {
    await page.click('#calModos [data-modo="todo"]'); await page.waitForTimeout(300);
    const h = await hechos(); if (h.join() !== '01,02,03') throw new Error(h.join());
    if (await page.textContent('#calFiltro')) throw new Error('queda el filtro');
  });
  console.log(errores.length ? 'errores de página: ' + errores.join(' | ') : 'sin errores de página');
  await browser.close();
})();
