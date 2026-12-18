// Prueba de la v124: con una sesión guardada, al abrir la app no se ven
// ni la contraseña ni «Continuar con Google»: se abre directamente.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const OUT = process.argv[2];
const B = 'http://127.0.0.1:8091';
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  let lento = 0;
  await ctx.route('https://dorunbacwnkwdatfscri.supabase.co/**', async r => {
    const u = new URL(r.request().url());
    if (lento && u.pathname.endsWith('/yo_gymbro')) await new Promise(f => setTimeout(f, lento));
    const resp = await fetch(B + u.pathname + u.search, { method: r.request().method(), headers: (h => ({ 'content-type': 'application/json', ...(h.authorization ? { authorization: h.authorization } : {}) }))(r.request().headers()), body: r.request().method() === 'GET' ? undefined : (r.request().postData() || '{}') });
    r.fulfill({ status: resp.status, contentType: 'application/json', body: await resp.text() });
  });
  const page = await ctx.newPage();
  const errores = []; page.on('pageerror', e => errores.push(e.message));
  const paso = async (n, f) => { try { await f(); console.log('OK  ' + n); } catch (e) { console.log('MAL ' + n + ': ' + e.message.split('\n')[0]); } };
  const visto = () => page.evaluate(() => {
    const v = el => el && el.offsetParent !== null && !document.getElementById('authGate').classList.contains('hidden');
    return { pass: v(document.getElementById('authEmail')), google: v(document.getElementById('authGoogle')), titulo: v(document.getElementById('authTitle')) };
  });
  await fetch(B + '/__google?email=nadie@ejemplo.test');
  await paso('1 sin sesión: se ve la entrada con Google y «Entrar con contraseña»', async () => {
    await page.goto(B + '/?g=war300'); await page.waitForTimeout(1500);
    const v = await visto(); if (!v.google) throw new Error(JSON.stringify(v));
    await page.click('#authConPass');
    await page.fill('#authEmail', 'carloswxht+war300@gmail.com'); await page.fill('#authPass', 'clave-prueba-1'); await page.click('#authSubmit');
    await page.waitForTimeout(3000);
    if (await page.isVisible('#legalGate')) { await page.check('#legalCheck'); await page.click('#legalAceptar'); await page.waitForTimeout(800); }
  });
  await paso('2 con sesión y respuesta lenta (2 s): nunca se ve la contraseña ni Google, y abre', async () => {
    lento = 2000;
    await page.goto(B + '/?g=war300', { waitUntil: 'commit' });
    let malo = null;
    for (let i = 0; i < 30; i++) {
      await page.waitForTimeout(100);
      try { const v = await visto(); if (v.pass || v.google || v.titulo) { malo = v; break; } } catch (e) {}
    }
    await page.screenshot({ path: `${OUT}/a1-abriendo.png` });
    if (malo) throw new Error('se vio la entrada: ' + JSON.stringify(malo));
    await page.waitForTimeout(1500);
    if (!(await page.evaluate(() => document.getElementById('authGate').classList.contains('hidden')))) throw new Error('no abrió');
    lento = 0;
  });
  await paso('3 sesión que ya no vale: vuelve a salir la entrada', async () => {
    await page.evaluate(() => { const k = 'gymbro.sb.war300'; const s = JSON.parse(localStorage.getItem(k)); s.access_token = 'malo'; s.refresh_token = 'malo'; s.expires_at = 1; localStorage.setItem(k, JSON.stringify(s)); localStorage.removeItem('gymbro.sesion.war300.yo'); });
    await page.goto(B + '/?g=war300'); await page.waitForTimeout(4000);
    const v = await visto(); if (!v.google) throw new Error(JSON.stringify(v));
    await page.screenshot({ path: `${OUT}/a2-entrada.png` });
  });
  console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'sin errores de página');
  await browser.close();
})();
