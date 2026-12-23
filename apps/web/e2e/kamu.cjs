// Kamu ilanları sayfasını uçtan uca dener: ziyaretçiye açık olduğu, kaynağa kaç kez gidildiği, arama ve filtreler, telefon görünümü.
// Kariyer Kapısı'na istek gitmez; yayını buradaki sahte sunucu verir.
//
// Çalıştırma (apps/web içinde): pnpm e2e (bütün takımlar) ya da yalnızca bu takım için node e2e/kamu.cjs
const http = require('http');
const { BASE, RSS_PORT, WAIT, check, section, kit, openBrowser, main } = require('./harness.cjs');
const { sql } = require('./mock-supabase.cjs');

const item = (id, title, category, date) =>
  `<item><guid isPermaLink="true">${id}</guid><link>https://kariyerkapisi.gov.tr/IlanDetay?i=${id}</link><category>${category}</category><title>${title}</title><pubDate>${date}</pubDate></item>`;
// Şartları packages/core/src/public-job-requirements.ts içinde kayıtlı gerçek ilan kimlikleri; başlıklar uydurmadır.
const UZMAN = '0c36199b-a675-4ed5-b418-7df9decea6fa'; // lisans, KPSS en az 70, yabancı dil en az 60
const ER = '92135805-df9f-4c53-b2c8-4ef7f03e7595'; // en az ilköğretim, KPSS yok
const RSS = `<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>Deneme</title>
${item('d1', 'ÖRNEK BAKANLIĞI - ŞOFÖR ALIMI', 'Sözleşmeli Personel İlanları', 'Wed, 09 Dec 2026 09:00:00 +0300')}
${item('d2', 'DENEME ÜNİVERSİTESİ - ' + 'ÇOK UZUN BAŞLIK '.repeat(12), 'Merkezi Yerleştirme (ÖSYM)', 'Thu, 17 Dec 2026 09:00:00 +0300')}
${item('d3', 'DENEME ÜNİVERSİTESİ - MÜHENDİS ALIMI', 'Sözleşmeli Personel İlanları', 'Fri, 18 Dec 2026 09:00:00 +0300')}
${item(UZMAN, 'ÖRNEK KURUM - YARIŞMA SINAVI', 'A Grubu Memur (Kariyer Meslek)', 'Mon, 07 Dec 2026 09:00:00 +0300')}
${item(ER, 'ÖRNEK KOMUTANLIK - ER TEMİNİ', 'Askeri Personel İlanları', 'Sun, 06 Dec 2026 09:00:00 +0300')}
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
    check('kapalı denemede ziyaretçi ilanları görür', (await count()) === 6, String(await count()));
    const before = hits;
    await Promise.all([api(), api(), api()]);
    check('sonraki istekler saklanan yanıttan gelir', hits === before, `${before} → ${hits}`);
  });

  await section('kamu 2', async () => {
    const cards = V(p.locator('section[aria-label="Kamu ilanları"] li'));
    check('başvurusu en son başlayan ilan başta', /MÜHENDİS ALIMI/.test(await cards.first().textContent()));
    check('başvurusu başlamamış ilan sonda ve belirtilir', /Başvuru başlayacak: 1 Mart 2096/.test(await cards.last().textContent()));
    check('her kartta kaynak yazar', (await cards.filter({ hasText: 'Kaynak: Kariyer Kapısı' }).count()) === 6);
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

  await section('aday bilgisi', async () => {
    const cards = V(p.locator('section[aria-label="Kamu ilanları"] li'));
    const education = V(p.getByLabel('Öğrenim durumun'));
    const kpss = V(p.getByLabel('KPSS puanın', { exact: true }));
    const language = V(p.getByLabel('Yabancı dil puanın', { exact: true }));
    const card = (text) => cards.filter({ hasText: text });
    await p.goto(BASE + '/kamu-ilanlari');
    check('bilgi girilmeden hepsi görünür', (await count()) === 6);
    const conditions = await card('YARIŞMA SINAVI').textContent();
    check('şartlar kartta yazar', /KPSSEn az 70.*Yabancı dilEn az 60.*Son başvuru31 Aralık 2026 17\.00/s.test(conditions), conditions);
    check('KPSS şartı yoksa yazar', /KPSSŞart yok/.test(await card('ER TEMİNİ').textContent()));
    check('şartı girilmemiş ilan bunu söyler', /KPSSHenüz girilmedi/.test(await card('ŞOFÖR').textContent()));

    await education.selectOption('ilkogretim');
    const primary = await cards.allTextContents();
    await education.selectOption('lisansustu');
    const graduate = await cards.allTextContents();
    check('öğrenim durumu listeyi değiştirir', primary.some((t) => /ER TEMİNİ/.test(t)) && !primary.some((t) => /YARIŞMA/.test(t)) && graduate.some((t) => /YARIŞMA/.test(t)), `${primary.length} / ${graduate.length}`);

    await kpss.fill('69,9');
    check('puanı yetmeyen ilan gizlenir', (await card('YARIŞMA SINAVI').count()) === 0 && (await count()) === 5);
    await kpss.fill('70');
    check('puanı yeten ilan işaretlenir', /Girdiğin bilgiler şartlara uyuyor/.test(await card('YARIŞMA SINAVI').textContent()));
    await language.fill('55');
    await p.getByRole('button', { name: 'Yine de göster' }).click();
    check('dil puanı yetmeyen ilanın nedeni yazar', /Yabancı dil puanın yetmiyor/.test(await cards.last().textContent()));
    await p.getByRole('button', { name: 'Gizle' }).click();
    await kpss.fill('170');
    check('geçersiz puan uyarı verir', await V(p.getByText('0 ile 100 arasında bir puan yaz.')).isVisible());
    await V(p.getByLabel('KPSS puanım yok')).check();
    check('KPSS yoksa ÖSYM yerleştirmesi gizlenir', (await card('ÇOK UZUN').count()) === 0 && (await count()) === 4, String(await count()));
    await p.reload();
    check('bilgiler sayfa yenilenince korunur', (await count()) === 4 && (await language.inputValue()) === '55' && (await V(p.getByLabel('KPSS puanım yok')).isChecked()));
    await V(p.getByLabel('Alanın ya da mesleğin')).selectOption('muhendislik');
    check('alanı geçen ilan başta ve işaretli', /Alanın ilanda geçiyor.*MÜHENDİS ALIMI/s.test(await cards.first().textContent()));
    await p.getByRole('button', { name: 'Temizle' }).click();
    check('bilgiler temizlenir', (await count()) === 6 && (await language.inputValue()) === '' && (await p.evaluate(() => localStorage.getItem('kamu-aday'))) === null);
  });

  await section('kamu 3', async () => {
    const m = await (await device({ width: 360, height: 740 })).newPage();
    await m.goto(BASE + '/kamu-ilanlari');
    check('telefonda ilanlar görünür', (await count(m)) === 6);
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
