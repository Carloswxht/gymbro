// Prueba de la v125: lo marcado «Hecho» no se puede cambiar (peso, series,
// repeticiones, ejercicio) hasta volverlo a «Pendiente». Gimnasio y casa.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { execSync } = require('child_process');
const OUT = process.argv[2];
const B = 'http://127.0.0.1:8091';
const sql = q => execSync(`psql -h /var/tmp/gympg -p 5445 -U postgres -d ${process.env.PGDATABASE || "login"} -Atc "${q}"`).toString().trim();
const orden = email => sql(`select p.reps from gymbro.progreso_gymbro p join comun.usuarios u on u.id = p.usuario_id where u.email = '${email}' and p.work_key = '__day_slots__'`);
let cortarDatos = 0;
(async () => {
  const browser = await chromium.launch();
  const nuevo = async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    await ctx.route('https://dorunbacwnkwdatfscri.supabase.co/**', async r => {
      const u = new URL(r.request().url());
      if (u.pathname.endsWith('/mis_datos_gymbro') && cortarDatos > 0){ cortarDatos--; return r.abort(); }
      const resp = await fetch(B + u.pathname + u.search, { method: r.request().method(), headers: (h => ({ 'content-type': 'application/json', ...(h.authorization ? { authorization: h.authorization } : {}) }))(r.request().headers()), body: r.request().method() === 'GET' ? undefined : (r.request().postData() || '{}') });
      r.fulfill({ status: resp.status, contentType: 'application/json', body: await resp.text() });
    });
    const page = await ctx.newPage(); page.on('pageerror', e => errores.push(e.message));
    return page;
  };
  const errores = [];
  const paso = async (n, f) => { try { await f(); console.log('OK  ' + n); } catch (e) { console.log('MAL ' + n + ': ' + e.message.split('\n')[0]); } };
  const entrar = async (page, email) => {
    await page.goto(B + '/?g=war300'); await page.waitForTimeout(1200);
    await page.fill('#authEmail', email); await page.fill('#authPass', 'clave-prueba-1'); await page.click('#authSubmit'); await page.waitForTimeout(3000);
  };
  const hoy = page => page.textContent('.tc-title');
  let page;
  const g = '#execCard .rc-sub';
  const abierta = (p, sel) => p.evaluate(s => { const b = document.querySelector(s + ' .rc-body'); return !!b && !b.hidden; }, sel);
  const toast = p => p.evaluate(() => (document.querySelector('.toast.show') || {}).textContent || '');
  await paso('1 gimnasio: abre la etiqueta del primero, se puede cambiar', async () => {
    page = await nuevo(); await entrar(page, 'carloswxht+war300@gmail.com');
    await page.evaluate(() => startTodayFromHome()); await page.waitForTimeout(1500);
    await page.click(`${g} >> nth=0 >> button.rc-dosis`); await page.waitForTimeout(300);
    if (!(await abierta(page, '.rc-sub'))) throw new Error('no abrió');
  });
  await paso('2 marcar «Hecho» cierra la tarjeta', async () => {
    await page.click(`${g} >> nth=0 >> .rt-check`); await page.waitForTimeout(400);
    if (await abierta(page, '.rc-sub')) throw new Error('sigue abierta');
    const t = await page.textContent(`${g} >> nth=0 >> .rt-check-label`); if (t !== 'Hecho') throw new Error(t);
  });
  await paso('3 hecho: tocar la etiqueta no abre nada y avisa', async () => {
    await page.click(`${g} >> nth=0 >> button.rc-dosis`, { force: true }); await page.waitForTimeout(300);
    if (await abierta(page, '.rc-sub')) throw new Error('se abrió');
    const t = await toast(page); if (!t.includes('Para cambiarlo')) throw new Error('aviso: ' + t);
    await page.screenshot({ path: `${OUT}/h1-hecho-bloqueado.png` });
  });
  await paso('4 hecho: tocar el ejercicio no abre las alternativas', async () => {
    await page.click(`${g} >> nth=0 >> button.rc-ex-name`, { force: true }); await page.waitForTimeout(400);
    if (await page.locator(`${g} >> nth=0 >> .rc-alt`).count()) throw new Error('abrió alternativas');
  });
  await paso('5 hecho: «Progreso» sí se puede mirar', async () => {
    await page.click(`${g} >> nth=0 >> [data-prog]`); await page.waitForTimeout(800);
    const vis = await page.evaluate(() => [...document.querySelectorAll('.modal, [id*=Modal], [id*=modal]')].some(m => m.offsetParent !== null || getComputedStyle(m).display !== 'none' && m.classList.contains('show')));
    const vista = await page.evaluate(() => currentView);
    if (!vis && vista === 'execution') throw new Error('no se abrió Progreso');
    await page.evaluate(() => { document.querySelectorAll('.modal.show, .show[id*=odal]').forEach(m => m.classList.remove('show')); if (currentView !== 'execution') showExecutionSilently(); }); await page.waitForTimeout(500);
  });
  await paso('6 quitar «Hecho» (Pendiente): ya se puede cambiar', async () => {
    await page.click(`${g} >> nth=0 >> .rt-check`); await page.waitForTimeout(400);
    const t = await page.textContent(`${g} >> nth=0 >> .rt-check-label`); if (t !== 'Pendiente') throw new Error(t);
    await page.click(`${g} >> nth=0 >> button.rc-dosis`); await page.waitForTimeout(300);
    if (!(await abierta(page, '.rc-sub'))) throw new Error('no abrió');
    await page.fill(`${g} >> nth=0 >> [data-f="series"]`, '5'); await page.press(`${g} >> nth=0 >> [data-f="series"]`, 'Tab'); await page.waitForTimeout(300);
    const e = await page.textContent(`${g} >> nth=0 >> .rc-dosis-txt`); if (!e.startsWith('5 ×')) throw new Error(e);
  });
  await paso('7 casa: lo hecho tampoco se cambia', async () => {
    await page.evaluate(() => goToHomeRoutine()); await page.waitForTimeout(1500);
    const c = '#view-home-routine .rc-sub:not(.off) >> nth=1';
    await page.click(`${c} >> .rt-check`); await page.waitForTimeout(500);
    await page.click(`${c} >> button.rc-dosis`, { force: true }); await page.waitForTimeout(300);
    if (await page.evaluate(() => [...document.querySelectorAll('#view-home-routine .rc-sub.done .rc-body')].some(b => !b.hidden))) throw new Error('se abrió');
    await page.screenshot({ path: `${OUT}/h2-casa.png` });
    await page.click(`${c} >> .rt-check`); await page.waitForTimeout(500);
    await page.click(`${c} >> button.rc-dosis`); await page.waitForTimeout(300);
    if (!(await page.evaluate(() => [...document.querySelectorAll('#view-home-routine .rc-sub .rc-body')].some(b => !b.hidden)))) throw new Error('pendiente y no abre');
  });
  console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'sin errores de página');
  await browser.close();
})();
