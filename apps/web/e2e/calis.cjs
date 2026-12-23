// ALES/YDS çalışma alanını uçtan uca dener: listeler, kelime kartları, test, boşluk doldurma, eşleştirme, sayısal
// alıştırmalar ve tarayıcıda saklanan ilerleme. Üyelik gerekmez; veritabanına dokunmaz.
//
// Çalıştırma (apps/web içinde): pnpm e2e (bütün takımlar) ya da yalnızca bu takım için node e2e/calis.cjs
const { readFileSync } = require('fs');
const path = require('path');
const { BASE, WAIT, check, section, kit, openBrowser, main } = require('./harness.cjs');

const LIST = 'yds-fiiller';
/** Dosyadaki kelimeler ve anlamları: ekrandaki sorunun doğru cevabı buradan bulunur. */
const words = readFileSync(path.join(__dirname, `../../../data/kelimeler/${LIST}.txt`), 'utf8')
  .split('\n')
  .filter((l) => l.trim() && !l.startsWith('#'))
  .map((l) => {
    const [entry, example] = l.split('|').map((s) => s.trim());
    const [term, meaning] = entry.split('=').map((s) => s.trim());
    return { term, meaning, blank: example && example.replace(/\*[^*]+\*/, '_____') };
  });

async function checks() {
  const { browser, device, errors } = await openBrowser();
  const p = await (await device({ width: 390, height: 800 })).newPage();
  const K = kit(p);
  const V = (locator) => locator.filter({ visible: true });
  const button = (name) => V(p.getByRole('button', { name, exact: true }));
  const seen = async (text) => {
    await V(p.getByText(text)).first().waitFor(WAIT).catch(() => {});
    return V(p.getByText(text)).first().isVisible();
  };
  const prompt = async () => (await V(p.getByTestId('soru')).textContent()).trim();
  const choices = () => V(p.locator('main section button[class*=min-h-14]'));
  const noOverflow = async (name) => check(`telefonda yana taşmaz: ${name}`, !(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)));
  const stored = () => p.evaluate(() => JSON.parse(localStorage.getItem('calisma-ilerleme') || '{}'));
  const open = async () => {
    await p.goto(`${BASE}/calis/${LIST}`);
    await p.waitForLoadState('networkidle').catch(() => {});
  };
  const solve = async () => {
    const q = await prompt();
    const w = words.find((x) => x.term === q || x.meaning === q || x.blank === q);
    return { word: w, answer: w.term === q ? w.meaning : w.term };
  };

  await section('çalış 1', async () => {
    await p.goto(BASE + '/hazirlik');
    await V(p.getByRole('link', { name: 'Çalışmaya başla' })).click();
    check('Sınav Hazırlık sayfasından çalışma alanına geçilir', await K.arrives('/calis'));
    check('ilk girişte sınav sorulur', await K.heading('Hangi sınava çalışıyorsun?'));
    await noOverflow('sınav seçimi');
    await V(p.locator('main').getByRole('link', { name: /^YDS/ })).click();
    check('YDS kendi sayfasında açılır', (await K.arrives('/calis/yds')) && (await K.heading('YDS')) && (await seen('Akademik fiiller')));
    check('YDS sayfasında ALES içeriği yok', !(await V(p.getByText('Sayısal: problemler')).count()));
    await noOverflow('sınav sayfası');
    await p.goBack();
    check('geri tuşu seçim ekranına takılmaz', await K.arrives('/hazirlik'), p.url());
    await p.goto(BASE + '/calis');
    check('sonraki girişte seçilen sınav açılır', await K.arrives('/calis/yds'), p.url());
    await V(p.getByRole('link', { name: 'Sınavı değiştir' })).click();
    await K.arrives('/calis/sec');
    await V(p.locator('main').getByRole('link', { name: /^YÖKDİL/ })).click();
    check('sınav değiştirilir', (await K.arrives('/calis/yokdil')) && (await K.heading('YÖKDİL')));
    await V(p.getByRole('link', { name: /Akademik fiiller/ })).click();
    await K.arrives(`/calis/${LIST}`);
    await V(p.locator('main').getByRole('link', { name: 'YÖKDİL', exact: true })).click();
    check('listeden seçili sınava dönülür', await K.arrives('/calis/yokdil'), p.url());
    await V(p.getByRole('link', { name: /Akademik fiiller/ })).click();
    check('liste sayfası açılır', (await K.arrives(`/calis/${LIST}`)) && (await K.heading('Akademik fiiller')) && (await seen('abandon')));
    await noOverflow('liste');
  });

  await section('çalış 2: test', async () => {
    await open();
    await button('Test Beş şıklı sorular; yanlışların sonda tekrar gelir.').click();
    const first = await solve();
    // İlk soruyu bilerek yanlış yap.
    const texts = await choices().allTextContents();
    check('soruda beş şık var', texts.length === 5, String(texts.length));
    await choices().nth(texts.findIndex((t) => t.slice(1) !== first.answer)).click();
    check('yanlış cevapta doğru anlam gösterilir', (await seen('Olmadı')) && (await seen(`${first.word.term}: ${first.word.meaning}`)));
    await noOverflow('test');
    await button('Devam').click();
    let steps = 1;
    let last = '';
    for (; steps < 15 && (await V(p.getByTestId('soru')).count()); steps++) {
      const { word, answer } = await solve();
      last = word.term;
      const labels = await choices().allTextContents();
      await choices().nth(labels.findIndex((t) => t.slice(1) === answer)).click();
      await button('Devam').click();
    }
    check('yanlış yapılan soru sonda tekrar sorulur', steps === 11 && last === first.word.term, `${steps} adım, son: ${last}`);
    check('sonuç ilk cevaplara göre', await seen('10 sorunun 9 tanesini ilk seferde bildin.'));
    const saved = (await stored())[LIST];
    check('ilerleme saklanır', Object.keys(saved).length === 10 && saved[first.word.term].box === 0, JSON.stringify(saved));
    await button('Listeye dön').click();
    await p.reload();
    check('ilerleme sayfa yenilenince durur', await seen(/0 öğrenildi · 10 çalışılıyor · 1 kelimenin tekrar zamanı geldi/));
    await p.goto(BASE + '/calis');
    check('ilerleme çalışma alanında görünür', await seen('1 kelimenin tekrar zamanı'));
  });

  await section('çalış 3: kartlar', async () => {
    await open();
    await button('Kelime kartları Kelimeyi gör, anlamını hatırla, kartı çevir.').click();
    const first = await prompt();
    await button('Anlamı göster').click();
    check('kart çevrilince anlam açılır', await seen(words.find((w) => w.term === first).meaning));
    await button('Tekrar göster').click();
    let last = '';
    for (let i = 0; i < 15 && (await button('Anlamı göster').count()); i++) {
      last = await prompt();
      await button('Anlamı göster').click();
      await button('Biliyordum').click();
    }
    check('"Tekrar göster" denen kart sonda yine gelir', last === first, `${first} / ${last}`);
    check('kart turu biter', await seen('10 kartın 9 tanesini ilk seferde bildin.'));
  });

  await section('çalış 4: boşluk doldurma', async () => {
    await open();
    await button('Boşluk doldurma Cümleye uyan kelimeyi seç, sınavdaki gibi.').click();
    const { word, answer } = await solve();
    await button('İpucu göster').click();
    check('ipucu anlamı gösterir', await seen(`İpucu: ${word.meaning}`));
    const labels = await choices().allTextContents();
    await choices().nth(labels.findIndex((t) => t.slice(1) === answer)).click();
    check('doğru kelime kabul edilir', await seen('Doğru!'));
    await button('Çalışmayı bitir').click();
    check('tur yarıda bırakılabilir', await K.heading('Akademik fiiller'));
  });

  await section('çalış 5: eşleştirme', async () => {
    await open();
    await button('Eşleştirme 6 kelimeyi anlamlarıyla eşle.').click();
    const tiles = (group) => V(p.getByRole('group', { name: group })).getByRole('button');
    const terms = await tiles('Kelimeler').allTextContents();
    const meaningOf = (t) => words.find((w) => w.term === t).meaning;
    await noOverflow('eşleştirme');
    await tiles('Kelimeler').nth(0).click();
    await tiles('Anlamlar').filter({ hasText: meaningOf(terms[1]) }).first().click();
    check('yanlış eş uyarılır', await seen('Bu ikisi eş değil, tekrar dene.'));
    for (const t of terms) {
      await V(p.getByRole('group', { name: 'Kelimeler' })).getByRole('button', { name: t, exact: true }).click();
      await V(p.getByRole('group', { name: 'Anlamlar' })).getByRole('button', { name: meaningOf(t), exact: true }).click();
    }
    check('eşleştirme biter', (await seen('Hepsini eşleştirdin')) && (await seen(/1 kelimede takıldın/)));
  });

  await section('çalış 6: sıfırlama', async () => {
    await open();
    await button('İlerlemeyi sıfırla').click();
    await button('Sil').click();
    check('ilerleme silinir', (await seen(/0 öğrenildi · 0 çalışılıyor/)) && !(await stored())[LIST]);
  });

  await section('çalış 7: sayısal', async () => {
    await p.goto(BASE + '/calis/sayisal');
    await K.heading('Sayısal: problemler');
    await p.waitForLoadState('networkidle').catch(() => {});
    await noOverflow('sayısal');
    for (const topic of ['Oran-orantı', 'Yaş', 'İşçi', 'Hız', 'Karışım', 'Kâr-zarar', 'Ortalama', 'Yüzde']) await V(p.getByText(topic, { exact: true })).click();
    check('konu seçilmeden başlanmaz', await button('En az bir konu seç').isDisabled());
    await V(p.getByText('İşçi', { exact: true })).click();
    await button('5').click();
    await button('Başla').click();
    const [, a, b] = /(\d+) günde.*?(\d+) günde/.exec(await prompt()).map(Number);
    await V(p.locator('main section button').filter({ hasText: new RegExp(`^[A-E]${(a * b) / (a + b)} gün$`) })).click();
    check('sayısal: doğru cevap ve çözüm', (await seen('Doğru!')) && (await seen(/Bir günde işin/)));
  });

  await section('çalış 8', async () => {
    await p.goto(BASE + '/calis/olmayan-liste');
    check('olmayan liste bulunamadı sayfasını gösterir', !(await V(p.getByText('Kelime kartları')).count()) && (await V(p.locator('h1')).count()) === 1);
    for (const width of [768, 1024]) {
      const d = await (await device({ width, height: 900 })).newPage();
      await d.goto(BASE + '/calis');
      const header = await d.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        wrapped: document.querySelector('header nav').offsetHeight > 45, // tek satır, başlıkların dolgusuyla 40 piksel
      }));
      check(`${width} piksel genişlikte menü taşmaz`, !header.overflow && !header.wrapped, JSON.stringify(header));
    }
  });

  check('çalışma alanı: tarayıcı hatası yok', errors.length === 0, errors.join(' || '));
  await browser.close();
}

module.exports = checks;
if (require.main === module) main([checks]);
