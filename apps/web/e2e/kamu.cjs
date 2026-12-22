// Kamu ilanları sayfasını uçtan uca dener: kimin görebildiği, kaynağa kaç kez gidildiği, arama ve filtreler, telefon görünümü.
// Kariyer Kapısı'na istek gitmez; yayını buradaki sahte sunucu verir.
//
// Çalıştırma (apps/web içinde): pnpm e2e (bütün takımlar) ya da yalnızca bu takım için node e2e/kamu.cjs
const http = require('http');
const { BASE, RSS_PORT, WAIT, check, section, kit, openBrowser, main } = require('./harness.cjs');
const { addMember, users, sql } = require('./mock-supabase.cjs');

const stamp = Date.now();
const MEMBER = `kamu-uye-${stamp}@example.com`;
const OUTSIDER = `kamu-davetsiz-${stamp}@example.com`;
const PW = 'yerel-deneme-1';

const item = (id, title, category, date) =>
  `<item><guid isPermaLink="true">${id}</guid><link>https://kariyerkapisi.gov.tr/IlanDetay?i=${id}</link><category>${category}</category><title>${title}</title><pubDate>${date}</pubDate></item>`;
const RSS = `<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>Deneme</title>
${item('d1', 'ÖRNEK BAKANLIĞI - ŞOFÖR ALIMI', 'Sözleşmeli Personel İlanları', 'Wed, 09 Dec 2026 09:00:00 +0300')}
${item('d2', 'DENEME ÜNİVERSİTESİ - ' + 'ÇOK UZUN BAŞLIK '.repeat(12), 'Merkezi Yerleştirme (ÖSYM)', 'Thu, 17 Dec 2026 09:00:00 +0300')}
${item('d3', 'DENEME ÜNİVERSİTESİ - MÜHENDİS ALIMI', 'Sözleşmeli Personel İlanları', 'Fri, 18 Dec 2026 09:00:00 +0300')}
${item('d4', 'ÖRNEK KURUM - UZMAN ALIMI', 'A Grubu Memur (Kariyer Meslek)', 'Thu, 01 Mar 2096 09:00:00 +0300')}
</channel></rss>`;

const api = (token) => fetch(BASE + '/api/kamu-ilanlari', token ? { headers: { authorization: `Bearer ${token}` } } : {});

async function checks() {
  let hits = 0;
  let down = true;
  const rss = http.createServer((_req, res) => {
    hits++;
    res.writeHead(down ? 503 : 200, { 'content-type': 'application/xml; charset=utf-8' });
    res.end(down ? 'bakım' : RSS);
  });
  await new Promise((resolve) => rss.listen(RSS_PORT, resolve));
  const { browser, device, errors } = await openBrowser();
  const p = await (await device()).newPage();
  const K = kit(p);
  const V = (locator) => locator.filter({ visible: true });
  const count = async (page = p) => {
    const status = page.locator('section[aria-label="Kamu ilanları"] p[role=status]').filter({ visible: true });
    await status.waitFor(WAIT).catch(() => {});
    return parseInt((await status.textContent().catch(() => '')) || '-1', 10);
  };
  /** Sayfanın ilan isteğinde kullandığı oturum anahtarını yakalar. */
  const tokenOf = async () => {
    const [request] = await Promise.all([p.waitForRequest('**/api/kamu-ilanlari'), p.goto(BASE + '/kamu-ilanlari')]);
    return request.headers().authorization.slice(7);
  };

  await addMember({ email: MEMBER, password: PW, name: 'Kamu Üye' });
  await addMember({ email: OUTSIDER, password: PW, name: 'Davetsiz Üye' });
  await sql('update public.profiles set beta_access_at = now() where id = $1', [users.get(MEMBER).id]);

  // Site herkese açıkken bile sayfa davetlilere kapalı kalmalı.
  await sql('update public.app_settings set closed_beta = false');
  await section('kamu 1', async () => {
    check('oturumsuz istek reddedilir', (await api()).status === 401);
    check('uydurma anahtar reddedilir', (await api('uydurma')).status === 401);
    await p.goto(BASE + '/kamu-ilanlari');
    check('site herkese açıkken de ziyaretçi kamu ilanlarını görmez', await K.heading('Kapalı deneme sürümündeyiz'));
    await K.login(OUTSIDER, PW);
    await K.arrives('/hesabim');
    await p.goto(BASE + '/kamu-ilanlari');
    check('davetsiz üyeden kod istenir', await K.heading('Davet kodunu gir'));
    const token = await p.evaluate(() => {
      const raw = document.cookie.split('; ').filter((c) => c.startsWith('sb-')).sort().map((c) => c.slice(c.indexOf('=') + 1)).join('');
      return JSON.parse(atob(decodeURIComponent(raw).replace(/^base64-/, '').replace(/-/g, '+').replace(/_/g, '/'))).access_token;
    });
    check('davetsiz üye API üzerinden de göremez', (await api(token)).status === 403);
    check('yetkisiz istekler kaynağa gitmez', hits === 0, String(hits));
    await K.signOut();
  });

  let token = '';
  await section('kamu 2', async () => {
    await K.login(MEMBER, PW);
    await K.arrives('/hesabim');
    token = await tokenOf();
    await V(p.locator('main [role=alert]')).waitFor(WAIT).catch(() => {});
    check('kaynak kapalıyken anlaşılır hata', /ulaşılamıyor/.test(await K.alert()), await K.alert());
    down = false;
    await p.getByRole('button', { name: 'Tekrar dene' }).click();
    check('kaynak açılınca ilanlar gelir', (await count()) === 4, String(await count()));
    const before = hits;
    await Promise.all([api(token), api(token), api(token)]);
    check('sonraki istekler saklanan yanıttan gelir', hits === before, `${before} → ${hits}`);
  });

  await section('kamu 3', async () => {
    const cards = V(p.locator('section[aria-label="Kamu ilanları"] li'));
    check('başvurusu en son başlayan ilan başta', /MÜHENDİS ALIMI/.test(await cards.first().textContent()));
    check('başvurusu başlamamış ilan sonda ve belirtilir', /Başvuru başlayacak: 1 Mart 2096/.test(await cards.last().textContent()));
    check('kart resmî sayfaya gider', (await cards.first().locator('a').getAttribute('href')) === 'https://kariyerkapisi.gov.tr/IlanDetay?i=d3');
    const long = await cards.nth(1).locator('h2 + p').textContent();
    check('uzun başlık kısaltılır', long.endsWith('...') && long.length <= 103, long);
    await p.getByPlaceholder('Kurum ya da ilan ara').fill('sofor');
    check('arama Türkçe harf farkını yok sayar', (await count()) === 1);
    await p.getByPlaceholder('Kurum ya da ilan ara').fill('');
    await V(p.getByLabel('İlan türü')).selectOption('Merkezi Yerleştirme (ÖSYM)');
    check('tür filtresi', (await count()) === 1);
    await V(p.getByLabel('İlan türü')).selectOption('');
    await V(p.getByLabel('Kurum', { exact: true })).selectOption('DENEME ÜNİVERSİTESİ');
    check('kurum filtresi', (await count()) === 2);
  });

  await section('kamu 4', async () => {
    const m = await (await device({ width: 360, height: 740 })).newPage();
    await kit(m).login(MEMBER, PW);
    await kit(m).arrives('/hesabim');
    await m.goto(BASE + '/kamu-ilanlari');
    check('telefonda ilanlar görünür', (await count(m)) === 4);
    check('telefonda sayfa yana taşmaz', !(await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)));
    await p.setViewportSize({ width: 768, height: 900 });
    check('tablette üst menü taşmaz', !(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)));
  });

  await sql('update public.app_settings set closed_beta = true');
  check('kamu ilanları: tarayıcı hatası yok', errors.length === 0, errors.join(' || '));
  await browser.close();
  rss.closeAllConnections();
  rss.close();
}

module.exports = checks;
if (require.main === module) main([checks]);
