// Örnek ilanları (data/ornek) sahte veritabanına yükler. Yerel deneme (demo.cjs) ve kapalı deneme takımı (deneme.cjs) kullanır.
const fs = require('fs');
const path = require('path');
const { registerHooks } = require('module');
const { sql } = require('./mock-supabase.cjs');

const DATA_DIR = path.join(__dirname, '../../../data/ornek');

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

/** Yönetici adına çalıştırır: admin_import, isteği yapanın yönetici olmasını ister. */
async function asAdmin(adminId, text, params) {
  await sql("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: adminId, role: 'authenticated' })]);
  try {
    return await sql(text, params);
  } finally {
    await sql("select set_config('request.jwt.claims', '', false)");
  }
}

/** Bütün örnek dosyaları içe aktarır ve yayına alır; yüklenen ilan sayısını döner. */
async function loadSamples(adminId) {
  const { parseImportText } = await import('../../../packages/core/src/index.ts');
  let count = 0;
  for (const file of fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json')).sort()) {
    const { payloads, issues } = parseImportText(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'), new Date());
    const errors = issues.filter((i) => i.level === 'error');
    if (errors.length) throw new Error(`${file}: ${JSON.stringify(errors)}`);
    for (const payload of payloads) {
      await asAdmin(adminId, 'select public.admin_import($1::jsonb, $2)', [JSON.stringify(payload), file]);
      count += payload.listings.length;
    }
  }
  await sql("update public.calls set status = 'yayinda' where sample");
  return count;
}

module.exports = { loadSamples };
