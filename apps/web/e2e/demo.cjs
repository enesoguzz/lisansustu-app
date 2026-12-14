// Siteyi örnek verilerle yerelde açar (canlı veritabanına dokunmaz): pnpm demo  (apps/web içinde)
//
// Sahte Supabase'i kurar, data/ornek içindeki örnek ilanları yükleyip yayına alır, iki hesap açar ve
// siteyi geliştirme modunda başlatır. Durdurmak için Ctrl+C.
//
//   Yönetici: yonetici@ornek.com / deneme1234
//   Üye:      uye@ornek.com / deneme1234 (davetli, puanları girilmiş)
//   Davet kodu: DENEME-2026
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { registerHooks } = require('module');
const { startMock, settings, addMember, users, sql } = require('./mock-supabase.cjs');

// packages/core uzantısız içe aktarma kullanır ("./catalog"); Node'un doğrudan yükleyebilmesi için ".ts" denenir.
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (specifier.startsWith('.') && !specifier.endsWith('.ts')) return next(specifier + '.ts', context);
      throw error;
    }
  },
});

const SITE_PORT = Number(process.env.PORT || 3000);
const MOCK_PORT = 54321;
const WEB_DIR = path.join(__dirname, '..');
const DATA_DIR = path.join(__dirname, '../../../data/ornek');

/** Yönetici adına içe aktarır: admin_import, isteği yapanın yönetici olmasını ister. */
async function asAdmin(adminId, text, params) {
  await sql("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: adminId, role: 'authenticated' })]);
  try {
    return await sql(text, params);
  } finally {
    await sql("select set_config('request.jwt.claims', '', false)");
  }
}

async function seed() {
  const { parseImportText } = await import('../../../packages/core/src/index.ts');
  await addMember({ email: 'yonetici@ornek.com', password: 'deneme1234', name: 'Deneme Yönetici', admin: true });
  await addMember({ email: 'uye@ornek.com', password: 'deneme1234', name: 'Deneme Üye' });
  const admin = users.get('yonetici@ornek.com');
  const member = users.get('uye@ornek.com');

  await sql("insert into public.invite_codes (code, note) values ('DENEME-2026', 'Yerel deneme')");
  await sql("update public.profiles set beta_access_at = now(), academic = $2 where id = $1", [
    member.id,
    JSON.stringify({ ales: { SAY: 81.5, EA: 77 }, gpa4: 3.12, languages: [{ exam: 'YDS', score: 72.5 }], field: 'muhendislik' }),
  ]);

  let count = 0;
  for (const file of fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json'))) {
    const { payloads, issues } = parseImportText(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'), new Date());
    const errors = issues.filter((i) => i.level === 'error');
    if (errors.length) throw new Error(`${file}: ${JSON.stringify(errors)}`);
    for (const payload of payloads) {
      await asAdmin(admin.id, 'select public.admin_import($1::jsonb, $2)', [JSON.stringify(payload), file]);
      count += payload.listings.length;
    }
  }
  await sql("update public.calls set status = 'yayinda'");
  return count;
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
