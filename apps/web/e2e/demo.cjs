// Siteyi örnek verilerle yerelde açar (canlı veritabanına dokunmaz): pnpm demo  (apps/web içinde)
//
// Sahte Supabase'i kurar, data/ornek içindeki örnek ilanları yükleyip yayına alır, iki hesap açar ve
// siteyi geliştirme modunda başlatır. Durdurmak için Ctrl+C.
//
//   Yönetici: yonetici@ornek.com / deneme1234
//   Üye:      uye@ornek.com / deneme1234 (davetli, puanları girilmiş)
//   Davet kodu: DENEME-2026
const { spawn } = require('child_process');
const path = require('path');
const { startMock, settings, addMember, users, sql } = require('./mock-supabase.cjs');
const { loadSamples } = require('./ornek.cjs');

const SITE_PORT = Number(process.env.PORT || 3000);
const MOCK_PORT = 54321;
const WEB_DIR = path.join(__dirname, '..');

async function seed() {
  await addMember({ email: 'yonetici@ornek.com', password: 'deneme1234', name: 'Deneme Yönetici', admin: true });
  await addMember({ email: 'uye@ornek.com', password: 'deneme1234', name: 'Deneme Üye' });
  const admin = users.get('yonetici@ornek.com');
  const member = users.get('uye@ornek.com');

  await sql("insert into public.invite_codes (code, note) values ('DENEME-2026', 'Yerel deneme')");
  await sql("update public.profiles set beta_access_at = now(), academic = $2 where id = $1", [
    member.id,
    JSON.stringify({ ales: { SAY: 81.5, EA: 77 }, gpa4: 3.12, languages: [{ exam: 'YDS', score: 72.5 }], field: 'muhendislik' }),
  ]);

  return loadSamples(admin.id);
}

async function main() {
  settings.siteUrl = `http://localhost:${SITE_PORT}`;
  const mock = await startMock(MOCK_PORT);
  const count = await seed();
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://localhost:${MOCK_PORT}`, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_yerel_deneme' };
  const site = spawn('pnpm', ['exec', 'next', process.env.DEMO_START ? 'start' : 'dev', '-p', String(SITE_PORT)], { cwd: WEB_DIR, env, stdio: 'inherit' });
  console.log(`\nÖrnek veri yüklendi: ${count} ilan. Site: http://localhost:${SITE_PORT}`);
  console.log('Yönetici: yonetici@ornek.com / deneme1234 · Üye: uye@ornek.com / deneme1234 · Davet kodu: DENEME-2026\n');
  const stop = () => {
    site.kill('SIGINT');
    mock.close();
    process.exit(0);
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
