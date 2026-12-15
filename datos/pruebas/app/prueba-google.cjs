// Prueba de la v122: entrar con Google (Google simulado por servidor.mjs:
// /__google elige la cuenta y lo enciende). Base «login» recién montada.
// Uso: node prueba-google.cjs <carpeta para las capturas>
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const OUT = process.argv[2], B = 'http://127.0.0.1:8091';
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'es-ES' });
  let sinGoogle = false;
  await ctx.route('https://dorunbacwnkwdatfscri.supabase.co/**', async r => {
    const u = new URL(r.request().url());
    if (sinGoogle && u.pathname === '/auth/v1/settings') return r.fulfill({ status: 200, contentType: 'application/json', body: '{"external":{"google":false}}' });
    const resp = await fetch(B + u.pathname + u.search, { redirect: 'manual', method: r.request().method(), headers: (h => ({ 'content-type': 'application/json', ...(h.authorization ? { authorization: h.authorization } : {}) }))(r.request().headers()), body: r.request().method() === 'GET' ? undefined : (r.request().postData() || '{}') });
    if (resp.status === 302) return r.fulfill({ status: 302, headers: { location: resp.headers.get('location') } });
    r.fulfill({ status: resp.status, contentType: 'application/json', body: await resp.text() });
  });
  const page = await ctx.newPage(); const errores = [];
  page.on('pageerror', e => errores.push(e.stack.split('\n').slice(0,3).join(' | ')));
  const paso = async (n, f) => { try { await f(); console.log('OK  ' + n); } catch (e) { console.log('MAL ' + n + ': ' + e.message.split('\n')[0]); } };
  const vis = s => page.isVisible(s);
  const msg = () => page.textContent('#authMsg');
  const google = async (email, nombre, g = 'war300') => {
    await fetch(B + '/__google?' + new URLSearchParams(email ? { email, nombre: nombre || '' } : { cancelar: '1' }));
    await page.goto(B + '/?g=' + g); await page.waitForTimeout(1200);
    await page.click('#authGoogle'); await page.waitForTimeout(2500);
  };
  const salir = async () => { await page.evaluate(() => document.getElementById('logoutBtn').click()); await page.waitForTimeout(2000); };
  const check = (c, t) => { if (!c) throw new Error(t); };

  await fetch(B + '/__google?cancelar=1');
  await paso('1 entrada: Google primero, contraseña escondida', async () => {
    await page.goto(B + '/?g=war300'); await page.waitForTimeout(1500);
    check(await vis('#authGoogle'), 'sin botón Google'); check(await vis('#authConPass'), 'sin entrar con contraseña');
    check(!(await vis('#authEmail')), 'el correo se ve');
    await page.screenshot({ path: OUT + '/v122-entrada.png' });
  });
  await paso('2 «Entrar con contraseña» abre el correo y la contraseña', async () => {
    await page.click('#authConPass'); await page.waitForTimeout(300);
    check(await vis('#authEmail') && await vis('#authPass') && await vis('#authForgot'), 'no se abre');
    check(!(await vis('#authConPass')), 'el botón sigue');
    await page.screenshot({ path: OUT + '/v122-con-contrasena.png' });
    await page.click('#authForgot'); await page.waitForTimeout(200);
    check(!(await vis('#authGoogle')), 'Google en recuperar');
  });
  await paso('3 Carlos con Google: entra a su cuenta de siempre', async () => {
    await google('carloswxht+war300@gmail.com');
    check(await page.evaluate(() => currentUser && currentUser.email) === 'carloswxht+war300@gmail.com', 'no entró: ' + await msg());
    console.log('   entrenos', await page.evaluate(async () => (await selEntrenos()).data.length), '| url', page.url());
    await salir();
  });
  await paso('4 Ana (Google, nueva): «Crear tu cuenta» y entra', async () => {
    await google('ana@gmail.test', 'Ana García');
    check(await vis('#authGaltaTxt'), 'sin pantalla de alta: ' + await msg());
    console.log('   ', await page.textContent('#authGaltaTxt'));
    await page.screenshot({ path: OUT + '/v122-crear.png' });
    await page.click('#authSubmit'); await page.waitForTimeout(500);
    console.log('   sin casilla:', await msg());
    await page.check('#authAceptoCheck'); await page.click('#authSubmit'); await page.waitForTimeout(3000);
    check(await page.evaluate(() => currentUser && currentUser.email) === 'ana@gmail.test', 'no entró: ' + await msg());
    check(!(await vis('#legalGate')), 'le pide la privacidad otra vez');
    await page.screenshot({ path: OUT + '/v122-ana-dentro.png' });
    await salir();
  });
  await paso('5 Ana vuelve con Google: entra directo', async () => {
    await google('ana@gmail.test');
    check(await page.evaluate(() => currentUser && currentUser.email) === 'ana@gmail.test', 'no entró: ' + await msg());
    await salir();
  });
  await paso('6 gimnasio sin registro libre: aviso', async () => {
    await google('bea@gmail.test', 'Bea', 'gym-sin');
    console.log('   ', await msg());
    check(await page.evaluate(() => !currentUser), 'entró');
    await page.screenshot({ path: OUT + '/v122-sin-cuenta.png' });
  });
  await paso('7 cuenta de otro gimnasio: aviso', async () => {
    await google('luna@ejemplo.test');
    console.log('   ', await msg());
    check(await page.evaluate(() => !currentUser), 'entró');
  });
  await paso('8 cancela en Google', async () => {
    await google(null);
    console.log('   ', await msg());
  });
  await paso('9 «Usar otra cuenta» en crear', async () => {
    await google('carla@gmail.test', 'Carla');
    check(await vis('#authGaltaTxt'), 'sin alta');
    await page.click('#authSwitch span'); await page.waitForTimeout(800);
    check(await vis('#authGoogle'), 'no vuelve');
    check(!(await page.evaluate(async () => (await sb.auth.getSession()).data.session)), 'sigue la sesión');
  });
  await paso('10 sin Google en Supabase: como siempre', async () => {
    sinGoogle = true;
    await page.evaluate(() => localStorage.removeItem('gymbro.google'));
    await page.goto(B + '/?g=war300'); await page.waitForTimeout(1500);
    check(!(await vis('#authGoogle')) && await vis('#authEmail'), 'no está como antes');
    await page.fill('#authEmail', 'carloswxht+war300@gmail.com'); await page.fill('#authPass', 'clave-prueba-1'); await page.click('#authSubmit'); await page.waitForTimeout(3000);
    check(await page.evaluate(() => currentUser && currentUser.email) === 'carloswxht+war300@gmail.com', 'no entra con contraseña');
    sinGoogle = false;
  });
  await paso('11 panel del dueño: Google primero; Carlos entra con Google', async () => {
    await fetch(B + '/__google?email=' + encodeURIComponent('carloswxht+war300@gmail.com'));
    const p2 = await ctx.newPage(); p2.on('pageerror', e => errores.push(e.message));
    await p2.goto(B + '/panel/?g=war300'); await p2.evaluate(() => localStorage.removeItem('gymbro.sb.war300'));
    await p2.goto(B + '/panel/?g=war300'); await p2.waitForTimeout(1500);
    check(await p2.isVisible('#eGoogle') && !(await p2.isVisible('#eCorreo')), 'panel sin Google primero');
    await p2.screenshot({ path: OUT + '/v122-panel.png' });
    await p2.evaluate(() => { localStorage.removeItem('gymbro.sb.war300'); });
    await p2.goto(B + '/panel/?g=war300'); await p2.waitForTimeout(1200);
    await p2.click('#eGoogle'); await p2.waitForTimeout(3000);
    check(await p2.isVisible('#vPanel'), 'no entra al panel: ' + await p2.textContent('#eMsg'));
    console.log('   ', await p2.textContent('#pNegocio'), '|', await p2.textContent('#pVersion'));
  });
  await paso('12 panel: Ana (socia) con Google no entra', async () => {
    await fetch(B + '/__google?email=ana@gmail.test');
    const p3 = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await p3.context().route('https://dorunbacwnkwdatfscri.supabase.co/**', async r => {
      const u = new URL(r.request().url());
      const resp = await fetch(B + u.pathname + u.search, { redirect: 'manual', method: r.request().method(), headers: (h => ({ 'content-type': 'application/json', ...(h.authorization ? { authorization: h.authorization } : {}) }))(r.request().headers()), body: r.request().method() === 'GET' ? undefined : (r.request().postData() || '{}') });
      if (resp.status === 302) return r.fulfill({ status: 302, headers: { location: resp.headers.get('location') } });
      r.fulfill({ status: resp.status, contentType: 'application/json', body: await resp.text() });
    });
    await p3.goto(B + '/panel/?g=war300'); await p3.waitForTimeout(1500);
    await p3.click('#eGoogle'); await p3.waitForTimeout(3000);
    console.log('   ', await p3.textContent('#eMsg'));
    check(!(await p3.isVisible('#vPanel')), 'entró');
  });
  await fetch(B + '/__google?apagar=1');
  console.log(errores.length ? 'ERRORES: ' + errores.join(' / ') : 'sin errores de página');
  await browser.close();
})();
