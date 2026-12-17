// Prueba de la v123: en pleno entreno de Pierna y core, salir a otra app y que
// Android recargue la página (a veces sin señal) no debe cambiarlo a Pecho.
// Necesita lo mismo que prueba-orden-dias.cjs.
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
  const musculos = p => p.textContent('#execMuscles');
  await paso('1 con señal: empieza el entreno de hoy (Pierna y core)', async () => {
    page = await nuevo(); await entrar(page, 'carloswxht+war300@gmail.com');
    await page.evaluate(() => startTodayFromHome()); await page.waitForTimeout(1500);
    const m = await musculos(page); if (!/Cuádriceps|Glúteo/.test(m) || /Pecho/.test(m)) throw new Error(m);
    await page.click('.rc-done-btn, [data-done]').catch(()=>{});
  });
  await paso('2 sale a otra app y Android recarga la página con mala señal: sigue en Pierna, no en Pecho', async () => {
    cortarDatos = 100; await page.reload(); await page.waitForTimeout(3500);
    const m = await musculos(page); if (/Pecho/.test(m) || !/Cuádriceps|Glúteo/.test(m)) throw new Error(m);
    await page.screenshot({ path: `${OUT}/v1-recarga-sin-senal.png` });
  });
  await paso('3 vuelve la señal: carga sola y sigue en Pierna y core', async () => {
    cortarDatos = 0; await page.waitForTimeout(7000);
    const m = await musculos(page); if (/Pecho/.test(m) || !/Cuádriceps|Glúteo/.test(m)) throw new Error(m);
    await page.screenshot({ path: `${OUT}/v2-con-senal.png` });
  });
  await paso('4 recarga normal con señal: sigue en Pierna y core', async () => {
    await page.reload(); await page.waitForTimeout(3500);
    const m = await musculos(page); if (/Pecho/.test(m) || !/Cuádriceps|Glúteo/.test(m)) throw new Error(m);
  });
  console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'sin errores de página');
  await browser.close();
})();
