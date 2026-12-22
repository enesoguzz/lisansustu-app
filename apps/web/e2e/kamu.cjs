// Kamu ilanları sayfasını uçtan uca dener: ziyaretçiye açık olduğu, kaynağa kaç kez gidildiği, arama ve filtreler, telefon görünümü.
// Kariyer Kapısı'na istek gitmez; yayını buradaki sahte sunucu verir.
//
// Çalıştırma (apps/web içinde): pnpm e2e (bütün takımlar) ya da yalnızca bu takım için node e2e/kamu.cjs
const http = require('http');
const { BASE, RSS_PORT, WAIT, check, section, kit, openBrowser, main } = require('./harness.cjs');
const { sql } = require('./mock-supabase.cjs');

const item = (id, title, category, date) =>
  `<item><guid isPermaLink="true">${id}</guid><link>https://kariyerkapisi.gov.tr/IlanDetay?i=${id}</link><category>${category}</category><title>${title}</title><pubDate>${date}</pubDate></item>`;
const RSS = `<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>Deneme</title>
${item('d1', 'ÖRNEK BAKANLIĞI - ŞOFÖR ALIMI', 'Sözleşmeli Personel İlanları', 'Wed, 09 Dec 2026 09:00:00 +0300')}
${item('d2', 'DENEME ÜNİVERSİTESİ - ' + 'ÇOK UZUN BAŞLIK '.repeat(12), 'Merkezi Yerleştirme (ÖSYM)', 'Thu, 17 Dec 2026 09:00:00 +0300')}
${item('d3', 'DENEME ÜNİVERSİTESİ - MÜHENDİS ALIMI', 'Sözleşmeli Personel İlanları', 'Fri, 18 Dec 2026 09:00:00 +0300')}
${item('d4', 'ÖRNEK KURUM - UZMAN ALIMI', 'A Grubu Memur (Kariyer Meslek)', 'Thu, 01 Mar 2096 09:00:00 +0300')}
</channel></rss>`;

const api = () => fetch(BASE + '/api/kamu-ilanlari');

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

  // Kapalı deneme açıkken de oturumsuz ziyaretçi görebilmeli.
  await sql('update public.app_settings set closed_beta = true');
  await section('kamu 1', async () => {
    await p.goto(BASE + '/kamu-ilanlari');
    await V(p.locator('main [role=alert]')).waitFor(WAIT).catch(() => {});
    check('kaynak kapalıyken anlaşılır hata', /ulaşılamıyor/.test(await K.alert()), await K.alert());
    down = false;
    await p.getByRole('button', { name: 'Tekrar dene' }).click();
    check('kapalı denemede ziyaretçi ilanları görür', (await count()) === 4, String(await count()));
    const before = hits;
    await Promise.all([api(), api(), api()]);
    check('sonraki istekler saklanan yanıttan gelir', hits === before, `${before} → ${hits}`);
  });

  await section('kamu 2', async () => {
    const cards = V(p.locator('section[aria-label="Kamu ilanları"] li'));
    check('başvurusu en son başlayan ilan başta', /MÜHENDİS ALIMI/.test(await cards.first().textContent()));
    check('başvurusu başlamamış ilan sonda ve belirtilir', /Başvuru başlayacak: 1 Mart 2096/.test(await cards.last().textContent()));
    check('her kartta kaynak yazar', (await cards.filter({ hasText: 'Kaynak: Kariyer Kapısı' }).count()) === 4);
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

  // Örnek yayındaki ilanlar: şoför, ÖSYM yerleştirmesi, mühendis, A grubu uzman.
  await section('aday bilgisi', async () => {
    await p.goto(BASE + '/kamu-ilanlari');
    check('bilgi girilmeden hepsi görünür', (await count()) === 4);
    await V(p.getByLabel('KPSS puanın var mı?')).selectOption('yok');
    check('KPSS yoksa ÖSYM yerleştirmesi gizlenir', (await count()) === 3);
    await V(p.getByLabel('Öğrenim durumun')).selectOption('lise');
    check('lise mezununa lisans isteyen ilanlar gizlenir', (await count()) === 1);
    await V(p.getByLabel('Öğrenim durumun')).selectOption('lisans');
    await V(p.getByLabel('Alanın ya da mesleğin')).selectOption('muhendislik');
    const cards = V(p.locator('section[aria-label="Kamu ilanları"] li'));
    check('alanı geçen ilan başta ve işaretli', (await count()) === 2 && /Alanın ilanda geçiyor.*MÜHENDİS ALIMI/s.test(await cards.first().textContent()));
    await p.reload();
    check('bilgiler sayfa yenilenince korunur', (await count()) === 2 && (await V(p.getByLabel('Öğrenim durumun')).inputValue()) === 'lisans');
    await p.getByRole('button', { name: 'Yine de göster' }).click();
    check('gizlenenler istenirse gösterilir', (await count()) === 4);
    await p.getByRole('button', { name: 'Temizle' }).click();
    check('bilgiler temizlenir', (await count()) === 4 && (await p.evaluate(() => localStorage.getItem('kamu-aday'))) === null);
  });

  await section('kamu 3', async () => {
    const m = await (await device({ width: 360, height: 740 })).newPage();
    await m.goto(BASE + '/kamu-ilanlari');
    check('telefonda ilanlar görünür', (await count(m)) === 4);
    check('telefonda sayfa yana taşmaz', !(await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)));
    await p.setViewportSize({ width: 768, height: 900 });
    check('tablette üst menü taşmaz', !(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)));
  });

  check('kamu ilanları: tarayıcı hatası yok', errors.length === 0, errors.join(' || '));
  await browser.close();
  rss.closeAllConnections();
  rss.close();
}

module.exports = checks;
if (require.main === module) main([checks]);
