import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sampleDoc, toPayload } from "./fixtures";
import { createTestDb, type Actor, type TestDb } from "./harness";

const U1 = "00000000-0000-0000-0000-0000000000a1";
const P1 = "00000000-0000-0000-0000-0000000000b1";
const C_LIVE = "00000000-0000-0000-0000-0000000000c1";
const L_LIVE = "00000000-0000-0000-0000-0000000000d1";

const SEED = `
  insert into public.universities (id, slug, name) values ('${U1}', 'ornek', 'Örnek Üniversitesi');
  insert into public.programs (id, university_id, slug, name) values ('${P1}', '${U1}', 'fizik', 'Fizik');
  insert into public.calls (id, university_id, academic_year, semester, title, status) values ('${C_LIVE}', '${U1}', 2026, 'bahar', 'Yayında', 'yayinda');
  insert into public.listings (id, university_id, call_id, program_id, degree) values ('${L_LIVE}', '${U1}', '${C_LIVE}', '${P1}', 'yl-tezli');
`;

describe("kapalı deneme", () => {
  let db: TestDb;
  let admin: { id: string };

  beforeAll(async () => {
    db = await createTestDb();
    admin = await db.createUser({ admin: true });
    await db.pg.exec(SEED);
    await db.rows("insert into public.invite_codes (code, max_uses) values ('DENEME-1', 2), ('TEKLI', 1)");
    await db.rows("insert into public.invite_codes (code, active) values ('KAPALI', false)");
    await db.rows("insert into public.invite_codes (code, expires_at) values ('ESKI', now() - interval '1 day')");
  });
  afterAll(() => db.close());

  const listings = (actor: Actor) => db.as(actor, async (tx) => (await tx.query("select id from public.listing_overview")).rows.length);
  const calls = (actor: Actor) => db.as(actor, async (tx) => (await tx.query("select id from public.calls")).rows.length);
  const call = <T>(actor: Actor, sql: string, params: unknown[] = []) => db.as(actor, async (tx) => (await tx.query<{ r: T }>(sql, params)).rows[0].r);

  it("varsayılan olarak açıktır: ziyaretçi ve davetsiz üye ilan görmez, yönetici görür", async () => {
    const member = await db.createUser();
    expect(await listings("anon")).toBe(0);
    expect(await calls("anon")).toBe(0);
    expect(await listings(member)).toBe(0);
    expect(await listings(admin)).toBe(1);
  });

  it("ziyaretçi kodun geçerli olup olmadığını sorabilir, başka bir şey öğrenemez", async () => {
    expect(await call<boolean>("anon", "select public.invite_is_valid(' deneme-1 ') as r")).toBe(true);
    expect(await call<boolean>("anon", "select public.invite_is_valid('KAPALI') as r")).toBe(false);
    expect(await call<boolean>("anon", "select public.invite_is_valid('ESKI') as r")).toBe(false);
    expect(await call<boolean>("anon", "select public.invite_is_valid('YOK') as r")).toBe(false);
    await expect(call("anon", "select count(*) as r from public.invite_codes")).rejects.toThrow(/permission denied/);
    await expect(call("anon", "select public.redeem_invite('DENEME-1') as r")).rejects.toThrow(/permission denied/);
    await expect(call("anon", `select public.consume_invite('DENEME-1', '${admin.id}') as r`)).rejects.toThrow(/permission denied/);
  });

  it("üye kodu kullanınca ilanları görür; aynı üye ikinci kez kullanırsa hak eksilmez", async () => {
    const member = await db.createUser();
    expect(await call<boolean>(member, "select public.redeem_invite('deneme-1') as r")).toBe(true);
    expect(await listings(member)).toBe(1);
    expect(await call<boolean>(member, "select public.redeem_invite('DENEME-1') as r")).toBe(true);
    const [code] = await db.rows<{ used_count: number }>("select used_count from public.invite_codes where code = 'DENEME-1'");
    expect(code.used_count).toBe(1);
  });

  it("kullanım sınırı dolan, kapatılan ya da süresi geçen kod reddedilir", async () => {
    const first = await db.createUser();
    const second = await db.createUser();
    expect(await call<boolean>(first, "select public.redeem_invite('TEKLI') as r")).toBe(true);
    expect(await call<boolean>(second, "select public.redeem_invite('TEKLI') as r")).toBe(false);
    expect(await call<boolean>(second, "select public.redeem_invite('KAPALI') as r")).toBe(false);
    expect(await call<boolean>(second, "select public.redeem_invite('ESKI') as r")).toBe(false);
    expect(await listings(second)).toBe(0);
  });

  it("kayıt formunda yazılan kod hesap açılırken kullanılır", async () => {
    await db.rows("insert into public.invite_codes (code) values ('KAYIT')");
    const [user] = await db.rows<{ id: string }>(
      "insert into auth.users (email, raw_user_meta_data) values ('davetli@example.com', $1) returning id",
      [JSON.stringify({ full_name: "Davetli", invite_code: "kayit" })],
    );
    expect(await listings({ id: user.id })).toBe(1);
    const [bad] = await db.rows<{ id: string }>(
      "insert into auth.users (email, raw_user_meta_data) values ('yanlis@example.com', $1) returning id",
      [JSON.stringify({ invite_code: "YANLIS" })],
    );
    expect(await listings({ id: bad.id })).toBe(0);
  });

  it("üye erişimini kendisi açamaz, ayarı değiştiremez, kod oluşturamaz", async () => {
    const member = await db.createUser();
    await expect(db.as(member, (tx) => tx.query(`update public.profiles set beta_access_at = now() where id = '${member.id}'`))).rejects.toThrow(/permission denied/);
    const changed = await db.as(member, async (tx) => (await tx.query("update public.app_settings set closed_beta = false")).affectedRows);
    expect(changed).toBe(0);
    await expect(db.as(member, (tx) => tx.query("insert into public.invite_codes (code) values ('BENIM')"))).rejects.toThrow(/row-level security/);
  });

  it("üye puanlarını kaydeder, başkasınınkini değiştiremez", async () => {
    const member = await db.createUser();
    const other = await db.createUser();
    const n = await db.as(member, async (tx) => (await tx.query(`update public.profiles set academic = '{"gpa4":3.1}' where id = '${member.id}'`)).affectedRows);
    expect(n).toBe(1);
    const m = await db.as(member, async (tx) => (await tx.query(`update public.profiles set academic = '{"gpa4":1}' where id = '${other.id}'`)).affectedRows);
    expect(m).toBe(0);
    await expect(db.as(member, (tx) => tx.query(`update public.profiles set academic = '[]' where id = '${member.id}'`))).rejects.toThrow(/check constraint/);
  });

  it("yönetici kod oluşturur, siteyi herkese açınca ziyaretçi de görür", async () => {
    await db.as(admin, (tx) => tx.query("insert into public.invite_codes (code, note) values ('YONETICI', 'Arkadaşlar')"));
    const [row] = await db.rows<{ created_by: string }>("select created_by from public.invite_codes where code = 'YONETICI'");
    expect(row.created_by).toBe(admin.id);
    await db.as(admin, (tx) => tx.query("update public.app_settings set closed_beta = false"));
    expect(await listings("anon")).toBe(1);
    await db.as(admin, (tx) => tx.query("update public.app_settings set closed_beta = true"));
    expect(await listings("anon")).toBe(0);
  });
});

describe("örnek veri", () => {
  let db: TestDb;
  let admin: { id: string };

  beforeAll(async () => {
    db = await createTestDb();
    admin = await db.createUser({ admin: true });
  });
  afterAll(() => db.close());

  it("içe aktarma örnek işaretini yazar; panelden silinince yalnızca örnek kayıtlar gider", async () => {
    const doc = sampleDoc();
    const sample = { ...doc, university: { ...doc.university, slug: "ornek-uni", name: "Örnek Üniversite" }, call: { ...doc.call, sample: true } };
    await db.as(admin, (tx) => tx.query("select public.admin_import($1::jsonb)", [JSON.stringify(toPayload(sample))]));
    await db.as(admin, (tx) => tx.query("select public.admin_import($1::jsonb)", [JSON.stringify(toPayload(doc))]));
    const flags = await db.rows<{ slug: string; sample: boolean }>(
      "select u.slug, c.sample from public.calls c join public.universities u on u.id = c.university_id order by 1",
    );
    expect(flags).toEqual([
      { slug: "bogazici", sample: false },
      { slug: "ornek-uni", sample: true },
    ]);

    await expect(db.as({ id: (await db.createUser()).id }, (tx) => tx.query("select public.admin_delete_sample_data()"))).rejects.toThrow(/yöneticilere/);
    const result = await db.as(admin, async (tx) => (await tx.query<{ r: unknown }>("select public.admin_delete_sample_data() as r")).rows[0].r);
    // Örnek üniversitenin genel kuralı da dosyadan geldiği için üniversite kalır; dönem ilanı ve programları gider.
    expect(result).toEqual({ calls: 1, programs: 2, universities: 0 });
    const left = await db.rows<{ n: number }>("select count(*)::int as n from public.listings");
    expect(left[0].n).toBe(3);
  });

  it("dönem ilanları özeti örnek işaretini gösterir", async () => {
    const rows = await db.as(admin, async (tx) => (await tx.query<{ sample: boolean }>("select sample from public.call_overview")).rows);
    expect(rows.every((r) => r.sample === false)).toBe(true);
  });
});

describe("geri bildirim", () => {
  let db: TestDb;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db.close());

  it("ziyaretçi ve üye yazar, okuyamaz; yönetici okur", async () => {
    const member = await db.createUser();
    const admin = await db.createUser({ admin: true });
    await db.as("anon", (tx) => tx.query("insert into public.feedback (email, message) values ('a@example.com', 'Merhaba, bir sorun var.')"));
    await db.as(member, (tx) => tx.query("insert into public.feedback (message, page) values ('Puanlarım sayfası güzel.', '/puanlarim')"));
    await expect(db.as(member, (tx) => tx.query("select * from public.feedback"))).resolves.toMatchObject({ rows: [] });
    await expect(db.as("anon", (tx) => tx.query("select * from public.feedback"))).rejects.toThrow(/permission denied/);
    await expect(db.as(member, (tx) => tx.query(`insert into public.feedback (user_id, message) values ('${admin.id}', 'Başkası adına')`))).rejects.toThrow(/permission denied/);
    const rows = await db.as(admin, async (tx) => (await tx.query<{ user_id: string | null }>("select user_id from public.feedback order by created_at")).rows);
    expect(rows).toHaveLength(2);
    expect(rows.filter((r) => r.user_id === member.id)).toHaveLength(1);
    await expect(db.as("anon", (tx) => tx.query("insert into public.feedback (message) values ('kısa')"))).rejects.toThrow(/check constraint/);
  });
});
