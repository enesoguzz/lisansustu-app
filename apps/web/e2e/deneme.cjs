// Kapalı deneme sürümünü uçtan uca dener: davet kodu, örnek ilanlar, Programlar ve ilan sayfaları, Puanlarım,
// kabul tahmini, yönetim panelindeki Kapalı deneme sekmesi ve İletişim formu.
//
// Çalıştırma (apps/web içinde): pnpm e2e (bütün takımlar) ya da yalnızca bu takım için node e2e/deneme.cjs
const { BASE, MOCK, WAIT, check, section, eventually, kit, openBrowser, main } = require('./harness.cjs');
const { addMember, users, sql, requestLog } = require('./mock-supabase.cjs');
const { loadSamples } = require('./ornek.cjs');

const stamp = Date.now();
const ADMIN = `deneme-yonetici-${stamp}@example.com`;
const MEMBER = `deneme-uye-${stamp}@example.com`;
const PW = 'yerel-deneme-1';
const CODE = 'KAPALI-DENEME';

/** Ziyaretçinin (oturumsuz) okuyabildiği satırlar. */
async function publicRows(resource) {
  const response = await fetch(`${MOCK}/rest/v1/${resource}`);
  return response.ok ? response.json() : [];
}
const one = async (text, params) => (await sql(text, params))[0];

async function checks() {
  const { browser, device, errors } = await openBrowser();
  const p = await (await device()).newPage();
  const K = kit(p);
  const { L } = K;
  const V = (locator) => locator.filter({ visible: true });
  const button = (name) => V(p.getByRole('button', { name, exact: true }));
  const seen = async (text, ms = WAIT.timeout) => {
    await V(p.getByText(text)).first().waitFor({ timeout: ms }).catch(() => {});
    return V(p.getByText(text)).first().isVisible();
  };
  const count = async () => {
    const status = V(p.locator('main section[aria-label=İlanlar] p[role=status]'));
    await status.waitFor(WAIT).catch(() => {});
    return Number(((await status.textContent().catch(() => '')) || '').replace(/\D/g, ''));
  };
  const waitIdle = async () => {
    await p.waitForLoadState('networkidle').catch(() => {});
    await p.waitForTimeout(300);
  };

  // Önceki takımlar siteyi herkese açmış olabilir; bu takım kapalı denemeyi dener.
  await sql('update public.app_settings set closed_beta = true');
  await addMember({ email: ADMIN, password: PW, name: 'Deneme Yönetici', admin: true });
  await addMember({ email: MEMBER, password: PW, name: 'Deneme Üye' });
  await sql("insert into public.invite_codes (code, max_uses) values ($1, 5)", [CODE]);
  const total = await loadSamples(users.get(ADMIN).id);
  const live = Number((await one("select count(*)::int as n from public.listings l join public.calls c on c.id = l.call_id where c.sample and not l.hidden")).n);

  check('örnek ilanların hepsi yüklendi', total === live, `${total} / ${live}`);

  // 1. Ziyaretçi
  await section('deneme 1', async () => {
    await p.goto(BASE + '/programlar');
    check('ziyaretçiye kapalı deneme anlatılır', await K.heading('Kapalı deneme sürümündeyiz'));
    check('ziyaretçi API üzerinden de ilan göremez', (await publicRows('listing_overview?select=id')).length === 0);
    check('ziyaretçi davet kodunun geçerliliğini sorabilir', (await (await fetch(`${MOCK}/rest/v1/rpc/invite_is_valid`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: CODE.toLowerCase() }) })).json()) === true);
    await p.goto(BASE + '/');
    check('ana sayfada "Nasıl çalışır" bölümü var', await seen('Nasıl çalışır?'));
  });

  // 2. Kayıtta geçersiz kod
  await section('deneme 2', async () => {
    const before = requestLog.filter((l) => l.includes('/signup')).length;
    await p.goto(BASE + '/kayit');
    await waitIdle();
    await L('Ad Soyad').fill('Kodsuz Aday');
    await L('E-posta').fill(`kodsuz-${stamp}@example.com`);
    await L('Şifre', { exact: true }).fill(PW);
    await L('Telefon').fill('05321112233');
    await L('Davet kodu').fill('YANLIS-KOD');
    await p.getByRole('checkbox').check();
    await button('Hesap oluştur').click();
    check('geçersiz davet koduyla kayıt yapılmaz', /davet kodu geçerli değil/.test(await K.alert()), await K.alert());
    check('geçersiz kodda hesap açma isteği gitmez', requestLog.filter((l) => l.includes('/signup')).length === before);
  });

  // 3. Davetsiz üye kodu girer
  await section('deneme 3', async () => {
    await K.login(MEMBER, PW);
    await K.arrives('/hesabim');
    await p.goto(BASE + '/programlar');
    check('davetsiz üyeden kod istenir', await K.heading('Davet kodunu gir'));
    await L('Davet kodu').fill('YANLIS');
    await button('Katıl').click();
    check('yanlış kod reddedilir', /geçerli değil/.test(await K.alert()), await K.alert());
    await L('Davet kodu').fill(' kapali-deneme ');
    await button('Katıl').click();
    check('doğru kodla ilanlar açılır', (await K.heading('Programlar')) && (await count()) === live, String(await count()));
    const profile = await one('select beta_access_at from public.profiles where id = $1', [users.get(MEMBER).id]);
    const code = await one('select used_count from public.invite_codes where code = $1', [CODE]);
    check('veritabanı: üyenin erişimi açıldı, kodun bir hakkı kullanıldı', profile.beta_access_at !== null && code.used_count === 1, JSON.stringify(code));
    check('örnek veri uyarısı görünür', await seen('“Örnek” etiketli ilanlar'));
    check('puan girmemiş üyeye "Puanlarımı gir" çağrısı', await seen('Kabul ihtimalini görmek için puanlarını gir'));
  });

  // 4. Arama ve filtreler
  await section('deneme 4', async () => {
    await p.getByPlaceholder('Program ya da üniversite ara').fill('bilgisayar');
    const cs = Number((await one("select count(*)::int as n from public.listing_overview where program_name = 'Bilgisayar Mühendisliği'")).n);
    check('arama Türkçe harf farkını yok sayar', (await count()) === cs, `${await count()} / ${cs}`);
    await p.getByPlaceholder('Program ya da üniversite ara').fill('');
    await V(p.getByLabel('Derece')).selectOption('doktora');
    const phd = Number((await one("select count(*)::int as n from public.listing_overview where degree = 'doktora'")).n);
    check('derece filtresi', (await count()) === phd, `${await count()} / ${phd}`);
    await button('Temizle').click();
    check('filtreleri temizle', (await count()) === live);
  });

  // 5. Puanlarım
  let listingId = '';
  await section('deneme 5', async () => {
    await p.goto(BASE + '/puanlarim');
    await K.heading('Puanlarım');
    await waitIdle();
    await V(p.getByLabel('Sayısal')).fill('abc');
    await button('Kaydet').click();
    check('sayı olmayan puan reddedilir', /bir sayı olmalı/.test(await K.alert()), await K.alert());
    await V(p.getByLabel('Sayısal')).fill('84,5');
    await V(p.getByLabel('Eşit Ağırlık')).fill('79');
    await V(p.getByLabel('Lisans not ortalaması')).fill('3,21');
    await button('Sınav ekle').click();
    await V(p.getByLabel('Puan', { exact: true })).fill('12');
    await V(p.getByLabel('Sınav', { exact: true })).selectOption('IELTS');
    await button('Kaydet').click();
    check('IELTS için 9 üstü puan reddedilir', /en fazla 9/.test(await K.alert()), await K.alert());
    await V(p.getByLabel('Sınav', { exact: true })).selectOption('YDS');
    await V(p.getByLabel('Puan', { exact: true })).fill('76,25');
    await V(p.getByLabel('Lisans alanın')).selectOption('muhendislik');
    await button('Kaydet').click();
    check('puanlar kaydedilir', await seen('Kaydedildi.'));
    const saved = (await one('select academic from public.profiles where id = $1', [users.get(MEMBER).id])).academic;
    check(
      'veritabanı: puanlar doğru biçimde',
      saved.ales.SAY === 84.5 && saved.ales.EA === 79 && saved.gpa4 === 3.21 && saved.languages[0].exam === 'YDS' && saved.languages[0].score === 76.25 && saved.field === 'muhendislik',
      JSON.stringify(saved),
    );

    await p.goto(BASE + '/programlar');
    await count();
    check('kartlarda yüzde ile kabul tahmini', await seen(/%\d+/));
    check('puan özeti görünür', await seen('ALES SAY 84,5'));
    const first = V(p.locator('main a[href^="/programlar/"]')).first();
    listingId = ((await first.getAttribute('href')) || '').split('/').pop();
    await p.goto(BASE + '/programlar/' + listingId);
    check('ilan sayfası açılır', await seen('Kabul tahmini', 15000));
    check('ilan sayfasında şartlar ve değerlendirme', (await seen('Başvuru şartları')) && (await seen('Değerlendirme')));
    check('ilan sayfasında şart kontrolü', await seen(/ALES: (SAY|EA|SÖZ)/));
  });

  // 6. Olmayan ilan
  await section('deneme 6', async () => {
    await p.goto(BASE + '/programlar/00000000-0000-0000-0000-000000000000');
    check('olmayan ilan', await K.heading('İlan bulunamadı'));
    await p.goto(BASE + '/programlar/bozuk');
    check('bozuk adres', await K.heading('İlan bulunamadı'));
  });

  // 7. İletişim formu
  await section('deneme 7', async () => {
    await p.goto(BASE + '/iletisim');
    await waitIdle();
    await V(p.getByLabel('Mesajın')).fill('Puanlarım sayfasında bir öneri var.');
    await button('Gönder').click();
    check('mesaj gönderilir', await seen('Mesajın bize ulaştı'));
    const row = await one('select user_id, message from public.feedback order by created_at desc limit 1');
    check('veritabanı: mesaj üyenin kimliğiyle kaydedildi', row && row.user_id === users.get(MEMBER).id, JSON.stringify(row));
    await K.signOut();
  });

  // 8. Yönetim: davet kodları, siteyi açma, geri bildirim, örnek verileri silme
  await section('deneme 8', async () => {
    await K.login(ADMIN, PW);
    await K.arrives('/hesabim');
    await p.goto(BASE + '/yonetim/davetler');
    check('Kapalı deneme sekmesi', await K.heading('Kapalı deneme'));
    check('kullanım sayısı görünür', await seen('1 kullanım / 5'));
    check('geri bildirim panelde görünür', await seen('Puanlarım sayfasında bir öneri var.'));
    await V(p.getByPlaceholder('Boşsa rastgele')).fill('yeni-kod');
    await V(p.getByPlaceholder('Sınırsız')).fill('2');
    await button('Kod oluştur').click();
    check('kod oluşturulur', await seen('YENI-KOD kodu oluşturuldu.'));
    const created = await one("select max_uses, active from public.invite_codes where code = 'YENI-KOD'");
    check('veritabanı: yeni kod', created && created.max_uses === 2 && created.active === true, JSON.stringify(created));
    await V(p.locator('main li').filter({ hasText: 'YENI-KOD' }).getByRole('button', { name: 'Kapat', exact: true })).click();
    check('kod kapatılır', await eventually(async () => (await one("select active from public.invite_codes where code = 'YENI-KOD'")).active === false));

    await button('Siteyi herkese aç').click();
    await button('Herkese aç').click();
    check('site herkese açılınca ziyaretçi ilanları görür', await eventually(async () => (await publicRows('listing_overview?select=id')).length === live));
    await button('Kapalı denemeye geri dön').click();
    await button('Davetlilere kapat').click();
    check('kapalı denemeye dönülünce ziyaretçi göremez', await eventually(async () => (await publicRows('listing_overview?select=id')).length === 0));

    await button('Örnek verileri sil').click();
    await button('Hepsini sil').click();
    check('örnek veriler silinir', await seen('Örnek veriler silindi.'));
    const left = await one('select count(*)::int as n from public.calls where sample');
    check('veritabanı: örnek dönem ilanı kalmadı', left.n === 0, JSON.stringify(left));
    await p.goto(BASE + '/programlar');
    check('ilan kalmayınca boş liste mesajı', await seen('Şu an yayında ilan yok'));
  });

  // 9. Telefon görünümü
  await section('deneme 9', async () => {
    await loadSamples(users.get(ADMIN).id);
    const m = await (await device({ width: 390, height: 800 })).newPage();
    const M = kit(m);
    await M.login(ADMIN, PW);
    await M.arrives('/hesabim');
    await m.goto(BASE + '/programlar');
    await m.locator('main a[href^="/programlar/"]').first().waitFor(WAIT).catch(() => {});
    const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    check('telefonda Programlar sayfası yana taşmaz', !overflow);
    check('telefonda filtreler kapalı başlar', !(await m.getByLabel('Derece').isVisible()));
    await m.getByRole('button', { name: /Filtreler/ }).click();
    check('telefonda filtreler açılır', await m.getByLabel('Derece').isVisible());
    await m.locator('main a[href^="/programlar/"]').first().click();
    await m.getByText('Kabul tahmini').first().waitFor(WAIT).catch(() => {});
    check('telefonda ilan sayfası yana taşmaz', !(await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)));
    for (const path of ['/hazirlik', '/rehber', '/kvkk', '/gizlilik', '/iletisim']) {
      await m.goto(BASE + path);
      await m.locator('h1').first().waitFor(WAIT).catch(() => {});
      check(`telefonda ${path} yana taşmaz`, !(await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)));
    }
  });

  await sql('update public.app_settings set closed_beta = true');
  check('kapalı deneme: tarayıcı hatası yok', errors.length === 0, errors.join(' || '));
  await browser.close();
}

module.exports = checks;
if (require.main === module) main([checks]);
