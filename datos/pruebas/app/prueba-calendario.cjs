// Prueba de la v126: Progreso → «Calendario». Días entrenados en color
// (casa en gris), días pasados sin entrenar marcados, resumen del mes,
// tocar un día enseña lo hecho y se puede ir al mes anterior.
// Base «login» recién montada; Carlos (clave-prueba-1). Pone sus entrenos
// en fechas relativas a hoy (este mes y el anterior).
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { execSync } = require('child_process');
const OUT = process.argv[2], B = 'http://127.0.0.1:8091';
const sql = q => execSync(`psql -h /var/tmp/gympg -p 5445 -U postgres -d login -Atc "${q}"`).toString().trim();
const pad = n => String(n).padStart(2, '0');
const hoy = new Date();
const ym = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const esteMes = ym(hoy);
const ant = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
const mesAnt = ym(ant);
const finAnt = new Date(hoy.getFullYear(), hoy.getMonth(), 0).getDate();
// Este mes: días 1 (Pierna), 2 (Empuje + casa) y hoy si hoy > 2; mes anterior: penúltimo día.
const U = `(select id from comun.usuarios where email='carloswxht+war300@gmail.com')`;
const N = `(select id from comun.negocios where slug='war300')`;
const ins = (f, dia, tipo, mus) => sql(`insert into gymbro.entrenos_gymbro(negocio_id,usuario_id,fecha,resumen,dia,tipo) values (${N},${U},'${f}','[{\\"muscleName\\":\\"${mus}\\",\\"subName\\":\\"Sub\\",\\"exName\\":\\"Ejercicio ${mus}\\",\\"series\\":\\"3\\",\\"reps\\":\\"10\\",\\"peso\\":50}]'::jsonb,${dia},'${tipo}')`);
sql(`delete from gymbro.entrenos_gymbro where usuario_id=${U}`);
ins(`${mesAnt}-${pad(finAnt - 1)}`, 3, 'gym', 'Espalda');
ins(`${esteMes}-01`, 2, 'gym', 'Cuádriceps');
ins(`${esteMes}-02`, 1, 'gym', 'Pecho');
ins(`${esteMes}-02`, 'null', 'casa', 'Cardio');
const dHoy = hoy.getDate();
const esperadoHechos = 2, esperadoFaltan = Math.max(0, dHoy - 1 - 2);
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

  await page.goto(B + '/?g=war300'); await page.waitForTimeout(1200);
  await page.fill('#authEmail', 'carloswxht+war300@gmail.com'); await page.fill('#authPass', 'clave-prueba-1'); await page.click('#authSubmit'); await page.waitForTimeout(3000);
  if (await page.isVisible('#legalGate')) { await page.check('#legalCheck'); await page.click('#legalAceptar'); await page.waitForTimeout(800); }

  await paso('1 Progreso tiene «Calendario» y abre el mes de hoy', async () => {
    await page.evaluate(() => goToStats()); await page.waitForTimeout(500);
    await page.click('#statsCalBtn'); await page.waitForTimeout(1500);
    if (!await page.isVisible('#view-stats-cal')) throw new Error('no se ve');
    const t = (await page.textContent('#calMes')).trim();
    const e0 = hoy.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }); const esperado = e0[0].toUpperCase() + e0.slice(1);
    if (t !== esperado) throw new Error(t + ' ≠ ' + esperado);
    if (!await page.isDisabled('#calNext')) throw new Error('deja ir al mes que viene');
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > 390) throw new Error('ancho ' + ancho);
    await page.screenshot({ path: `${OUT}/cal1-mes.png`, fullPage: true });
  });
  await paso('2 días entrenados en color, días sin entrenar marcados, hoy y futuro sin marca', async () => {
    const r = await page.evaluate(() => ({
      hechos: [...document.querySelectorAll('.cal-d.hecho')].map(e => e.dataset.f),
      faltan: document.querySelectorAll('.cal-d.falta').length,
      hoyFalta: !!document.querySelector('.cal-d.hoy.falta'),
      mezcla: getComputedStyle(document.querySelector('.cal-d.hecho[data-f$="-02"]')).backgroundImage,
    }));
    if (r.hechos.length !== esperadoHechos) throw new Error('hechos ' + r.hechos);
    if (r.faltan !== esperadoFaltan) throw new Error('faltan ' + r.faltan + ' ≠ ' + esperadoFaltan);
    if (r.hoyFalta) throw new Error('hoy sale como falta');
    if (!r.mezcla.includes('gradient')) throw new Error('gimnasio + casa el mismo día no salen los dos');
  });
  await paso('3 resumen del mes con las cifras', async () => {
    const t = await page.textContent('#calResumen');
    if (!t.includes(`${esperadoHechos}días entrenados`) || !t.includes(`${esperadoFaltan}`)) throw new Error(t);
  });
  await paso('4 tocar un día entrenado enseña lo hecho; otra vez lo oculta', async () => {
    await page.click(`.cal-d[data-f="${esteMes}-02"]`); await page.waitForTimeout(500);
    const t = await page.textContent('#calDetalle');
    if (!t.includes('Ejercicio Pecho') || !t.includes('En casa')) throw new Error(t);
    await page.screenshot({ path: `${OUT}/cal2-dia.png`, fullPage: true });
    await page.click(`.cal-d[data-f="${esteMes}-02"]`); await page.waitForTimeout(400);
    if ((await page.textContent('#calDetalle')).includes('Ejercicio Pecho')) throw new Error('no se oculta');
  });
  await paso('5 mes anterior: cuenta solo desde el primer entreno y no deja ir más atrás', async () => {
    await page.click('#calPrev'); await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({ h: document.querySelectorAll('.cal-d.hecho').length, f: document.querySelectorAll('.cal-d.falta').length, prev: document.getElementById('calPrev').disabled }));
    if (r.h !== 1 || r.f !== 1 || !r.prev) throw new Error(JSON.stringify(r));
    await page.screenshot({ path: `${OUT}/cal3-anterior.png`, fullPage: true });
  });
  await paso('6 volver atrás lleva a Progreso', async () => {
    await page.click('#statsCalBackBtn'); await page.waitForTimeout(600);
    if (!await page.isVisible('#view-stats')) throw new Error('no vuelve');
  });
  console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'sin errores de página');
  await browser.close();
})();
