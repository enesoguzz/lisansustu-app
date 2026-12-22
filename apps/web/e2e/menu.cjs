// Üst menüyü uçtan uca dener: başlıklar, fare / dokunma / klavye ile açılan alt listeler ve telefondaki menü.
//
// Çalıştırma (apps/web içinde): pnpm e2e (bütün takımlar) ya da yalnızca bu takım için node e2e/menu.cjs
const { BASE, WAIT, check, section, kit, openBrowser, main } = require('./harness.cjs');

async function checks() {
  const { browser, device, errors } = await openBrowser();
  const V = (locator) => locator.filter({ visible: true });
  /** Sayfa içi bağlantıdan sonra bölüm başlığı, sabit menünün hemen altında mı? */
  const inView = (page, id) =>
    page
      .waitForFunction(
        (id) => {
          const el = document.getElementById(id);
          const header = document.querySelector('header').getBoundingClientRect();
          const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
          const top = el ? el.getBoundingClientRect().top : -1;
          return top >= header.bottom && (top < header.bottom + 60 || atEnd);
        },
        id,
        WAIT,
      )
      .then(() => true, () => false);

  const p = await (await device({ width: 1280, height: 800 })).newPage();
  const K = kit(p);
  const nav = p.locator('nav[aria-label="Ana menü"]');
  const head = (name) => nav.getByRole('button', { name, exact: true });
  const links = async (scope) => (await V(scope.getByRole('link')).locator('span:first-child').allTextContents()).join(',');

  await section('menü 1: masaüstü', async () => {
    await p.goto(BASE + '/');
    await p.waitForLoadState('networkidle').catch(() => {});
    const titles = (await V(nav.locator(':scope > a, :scope > div > button')).allTextContents()).join(',');
    check('üç başlık var', titles === 'Yüksek Lisans-Doktora,Sınavlar,Kamu İlanları', titles);
    await head('Sınavlar').hover();
    check('fareyle Sınavlar alt listesi açılır', (await links(nav)) === 'YDS,ALES,YÖKDİL,Sınav Hazırlık', await links(nav));
    await head('Sınavlar').click();
    check('tıklama açık listeyi kapatmaz', (await links(nav)) !== '');
    await V(nav.getByRole('link', { name: /^ALES/ })).click();
    check('ALES, çalışma alanının ALES bölümüne gider', (await K.arrives('/calis#ales')) && (await inView(p, 'ales')), p.url());
    check('seçimden sonra liste kapanır', (await links(nav)) === '', await links(nav));
    await head('Yüksek Lisans-Doktora').hover();
    check('Yüksek Lisans-Doktora alt listesi', (await links(nav)) === 'Programlar,Puanlarım,Rehberler', await links(nav));
    await p.mouse.move(640, 700);
    check('fare çekilince kapanır', (await links(nav)) === '');
  });

  await section('menü 2: klavye', async () => {
    await head('Sınavlar').focus();
    await p.keyboard.press('Enter');
    check('Enter ile açılır', (await head('Sınavlar').getAttribute('aria-expanded')) === 'true');
    await p.keyboard.press('Tab');
    await p.keyboard.press('Escape');
    const focused = await p.evaluate(() => document.activeElement.textContent);
    check('Esc kapatır ve odağı başlığa döndürür', (await links(nav)) === '' && focused === 'Sınavlar', focused);
  });

  const m = await (await device({ width: 360, height: 640 })).newPage();
  const M = kit(m);
  const mobile = m.locator('nav[aria-label="Mobil menü"]');
  await section('menü 3: telefon', async () => {
    await m.goto(BASE + '/');
    await m.waitForLoadState('networkidle').catch(() => {});
    await m.getByRole('button', { name: 'Menüyü aç' }).click();
    await mobile.getByRole('button', { name: 'Sınavlar' }).click();
    check('telefonda alt liste açılır', (await links(mobile)).startsWith('YDS,ALES,YÖKDİL,Sınav Hazırlık'), await links(mobile));
    check('telefonda yana taşmaz', !(await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)));
    await V(mobile.getByRole('link', { name: /^YÖKDİL/ })).click();
    check('YÖKDİL ilgili bölüme gider', (await M.arrives('/hazirlik#dil')) && (await inView(m, 'dil')), m.url());
    await mobile.waitFor({ state: 'detached', ...WAIT }).catch(() => {});
    check('seçimden sonra menü kapanır', (await mobile.count()) === 0);
    await m.getByRole('button', { name: 'Menüyü aç' }).click();
    await V(mobile.getByRole('link', { name: 'Kamu İlanları' })).click();
    check('Kamu İlanları doğrudan açılır', await M.arrives('/kamu-ilanlari'));
  });

  check('menü: tarayıcıda hata yok', errors.length === 0, errors.join(' | '));
  await browser.close();
}

module.exports = checks;
if (require.main === module) main([checks]);
