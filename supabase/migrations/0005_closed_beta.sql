-- Adım 4: Kapalı deneme sürümü.
--
-- - Davet kodları: kapalı deneme açıkken ilanları yalnızca davet koduyla katılan üyeler ve yöneticiler görür.
--   Herkese açılırken bir ayar kapatılır (app_settings.closed_beta); dosya ya da kod değişmez.
-- - Örnek veri işareti: deneme için hazırlanmış dönem ilanları (calls.sample) sitede "Örnek" etiketiyle görünür
--   ve panelden topluca silinebilir.
-- - Ziyaretçi sayfaları için ilan görünümü (listing_overview).
-- - Adayın puanları (profiles.academic): kabul tahmini bunlarla yapılır.

-- ---------------------------------------------------------------- ayarlar

-- Tek satırlık site ayarları.
create table public.app_settings (
  id boolean primary key default true check (id),
  -- true: ilanları yalnızca davetli üyeler ve yöneticiler görür.
  closed_beta boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.app_settings default values;

alter table public.app_settings enable row level security;

create policy "Herkes site ayarlarını görür"
  on public.app_settings for select to anon, authenticated using (true);
create policy "Yönetici site ayarlarını değiştirir"
  on public.app_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

revoke all on public.app_settings from anon, authenticated;
grant select on public.app_settings to anon, authenticated;
grant update (closed_beta) on public.app_settings to authenticated;

create trigger app_settings_touch before update on public.app_settings
  for each row execute function public.touch_if_changed();

-- ---------------------------------------------------------------- davet kodları

-- Üyenin kapalı denemeye katıldığı an. Yalnızca davet kodu kullanılınca (sunucu tarafında) yazılır;
-- üyenin bu sütunu değiştirme izni yoktur.
alter table public.profiles add column beta_access_at timestamptz;

create table public.invite_codes (
  -- Büyük harf, rakam ve tire: "DENEME-2026"
  code text primary key check (code ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$' and char_length(code) between 4 and 40),
  note text check (char_length(note) <= 200),
  -- Boş: sınırsız.
  max_uses integer check (max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null
);

alter table public.invite_codes enable row level security;

create policy "Yönetici davet kodlarını yönetir"
  on public.invite_codes for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

revoke all on public.invite_codes from anon, authenticated;
grant select, insert, delete on public.invite_codes to authenticated;
grant update (note, max_uses, expires_at, active) on public.invite_codes to authenticated;

-- Kod yazılırken yapılan küçük farkları yok sayar: " deneme-2026 " → "DENEME-2026"
create function public.normalize_invite(code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select upper(btrim(coalesce(code, '')));
$$;

revoke execute on function public.normalize_invite(text) from public, anon, authenticated;

-- Kod şu an kullanılabilir mi? Kayıt formu, hesap açmadan önce sorar. Kodun kendisi dışında bilgi vermez.
create function public.invite_is_valid(code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.invite_codes i
    where i.code = public.normalize_invite(invite_is_valid.code)
      and i.active
      and (i.expires_at is null or i.expires_at > now())
      and (i.max_uses is null or i.used_count < i.max_uses)
  );
$$;

revoke execute on function public.invite_is_valid(text) from public;
grant execute on function public.invite_is_valid(text) to anon, authenticated;

-- Kodu bir üye için kullanır. API'ye açık değildir; kayıt tetikleyicisi ve redeem_invite çağırır.
create function public.consume_invite(p_code text, p_user uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  if exists (select 1 from public.profiles where id = p_user and beta_access_at is not null) then
    return true;
  end if;
  update public.invite_codes i
  set used_count = i.used_count + 1
  where i.code = public.normalize_invite(p_code)
    and i.active
    and (i.expires_at is null or i.expires_at > now())
    and (i.max_uses is null or i.used_count < i.max_uses)
  returning i.code into v_code;
  if v_code is null then
    return false;
  end if;
  update public.profiles set beta_access_at = now() where id = p_user;
  return true;
end;
$$;

revoke execute on function public.consume_invite(text, uuid) from public, anon, authenticated;

-- Giriş yapmış üyenin davet kodunu kullanması (Google ile gelenler ve kodu sonradan girenler).
create function public.redeem_invite(code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Önce giriş yapmalısın.' using errcode = '42501';
  end if;
  return public.consume_invite(code, auth.uid());
end;
$$;

revoke execute on function public.redeem_invite(text) from public, anon;
grant execute on function public.redeem_invite(text) to authenticated;

-- İsteği yapan kişi ilanları görebilir mi? Kapalı deneme kapalıysa herkes; açıksa davetli üyeler ve yöneticiler.
create function public.has_access()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not coalesce((select closed_beta from public.app_settings), true)
    or exists (
      select 1 from public.profiles
      where id = (select auth.uid()) and (role = 'admin' or beta_access_at is not null)
    );
$$;

revoke execute on function public.has_access() from public;
grant execute on function public.has_access() to anon, authenticated;

-- Kayıt formunda yazılan davet kodu, hesap oluşurken kullanılır.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_phone text := meta ->> 'phone';
begin
  insert into public.profiles (id, full_name, phone, school, kvkk_accepted_at)
  values (
    new.id,
    nullif(left(btrim(meta ->> 'full_name'), 120), ''),
    case when v_phone ~ '^05[0-9]{9}$' then v_phone end,
    nullif(left(btrim(meta ->> 'school'), 160), ''),
    case when meta ->> 'kvkk_accepted' = 'true' then now() end
  );
  if coalesce(meta ->> 'invite_code', '') <> '' then
    perform public.consume_invite(meta ->> 'invite_code', new.id);
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------- ilanların görünürlüğü

drop policy "Herkes yayındaki dönem ilanlarını görür" on public.calls;
drop policy "Herkes yayındaki ilanları görür" on public.listings;

create policy "Erişimi olan yayındaki dönem ilanlarını görür"
  on public.calls for select to anon, authenticated
  using (status = 'yayinda' and (select public.has_access()));
create policy "Erişimi olan yayındaki ilanları görür"
  on public.listings for select to anon, authenticated
  using (
    not hidden
    and (select public.has_access())
    and exists (select 1 from public.calls c where c.id = listings.call_id and c.status = 'yayinda')
  );

-- ---------------------------------------------------------------- örnek veri

alter table public.calls add column sample boolean not null default false;

-- Dönem ilanları özetine örnek işareti eklenir (sütun sona eklendiği için görünüm yerinde güncellenir).
create or replace view public.call_overview
with (security_invoker = true)
as
select
  c.id,
  c.university_id,
  u.slug as university_slug,
  u.name as university_name,
  u.short_name as university_short_name,
  c.institute,
  c.academic_year,
  c.semester,
  c.title,
  c.application_start,
  c.application_end,
  c.status,
  c.published_at,
  c.updated_at,
  (select count(*) from public.listings l where l.call_id = c.id)::integer as listing_count,
  (select count(*) from public.listings l where l.call_id = c.id and l.accepting)::integer as open_count,
  c.sample
from public.calls c
join public.universities u on u.id = c.university_id;

-- ---------------------------------------------------------------- ziyaretçi sayfaları için ilan görünümü

-- Yayındaki, gizlenmemiş ilanlar; program, üniversite ve dönem bilgileriyle. Erişim kuralları sorgulayana göre uygulanır.
create view public.listing_overview
with (security_invoker = true)
as
select
  l.id,
  l.call_id,
  l.program_id,
  l.university_id,
  l.degree,
  l.mode,
  l.language,
  l.accepting,
  coalesce(l.application_end, c.application_end) as application_end,
  c.application_start,
  l.quota_total,
  l.ales_required,
  l.ales_say_min,
  l.ales_soz_min,
  l.ales_ea_min,
  l.gpa_min4,
  l.gpa_min100,
  l.lang_required,
  l.yds_min,
  l.details,
  coalesce(l.source_url, c.source_url) as source_url,
  l.updated_at,
  p.name as program_name,
  p.slug as program_slug,
  p.institute,
  p.field,
  p.url as program_url,
  u.name as university_name,
  u.short_name as university_short_name,
  u.slug as university_slug,
  u.city,
  u.kind as university_kind,
  u.website as university_website,
  c.title as call_title,
  c.academic_year,
  c.semester,
  c.timeline,
  c.notes as call_notes,
  c.apply_url,
  c.sample
from public.listings l
join public.calls c on c.id = l.call_id
join public.programs p on p.id = l.program_id
join public.universities u on u.id = l.university_id
where not l.hidden and c.status = 'yayinda';

revoke all on public.listing_overview from anon, authenticated;
grant select on public.listing_overview to anon, authenticated;

-- Örnek dönem ilanlarını (ilanlarıyla birlikte) siler. Örnek verinin eklediği ve başka ilanı kalmayan
-- programlar ile hiçbir kaydı kalmayan üniversiteler de silinir; gerçek veriye dokunulmaz.
create function public.admin_delete_sample_data()
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_unis uuid[];
  n_calls integer;
  n_programs integer;
  n_unis integer;
begin
  if not public.is_admin() then
    raise exception 'Bu işlem yalnızca yöneticilere açık.' using errcode = '42501';
  end if;
  select coalesce(array_agg(distinct university_id), '{}') into v_unis from public.calls where sample;

  delete from public.calls where sample;
  get diagnostics n_calls = row_count;

  delete from public.programs p
  where p.university_id = any (v_unis)
    and not exists (select 1 from public.listings l where l.program_id = p.id);
  get diagnostics n_programs = row_count;

  delete from public.universities u
  where u.id = any (v_unis)
    and not exists (select 1 from public.calls c where c.university_id = u.id)
    and not exists (select 1 from public.programs p where p.university_id = u.id)
    and not exists (select 1 from public.university_rules r where r.university_id = u.id);
  get diagnostics n_unis = row_count;

  return jsonb_build_object('calls', n_calls, 'programs', n_programs, 'universities', n_unis);
end;
$$;

revoke execute on function public.admin_delete_sample_data() from public, anon;
grant execute on function public.admin_delete_sample_data() to authenticated;

-- ---------------------------------------------------------------- adayın puanları

-- Biçimi packages/core/src/prediction.ts (APPLICANT_SCHEMA) tanımlar; site kaydetmeden önce denetler.
alter table public.profiles
  add column academic jsonb not null default '{}'::jsonb
  check (jsonb_typeof(academic) = 'object' and pg_column_size(academic) <= 4000);

grant update (academic) on public.profiles to authenticated;

-- ---------------------------------------------------------------- geri bildirim

-- İletişim sayfasından gelen mesajlar. Herkes yazabilir; yalnızca yönetici okur.
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  email text check (char_length(email) <= 200),
  message text not null check (char_length(btrim(message)) between 5 and 4000),
  page text check (char_length(page) <= 300),
  handled boolean not null default false
);

alter table public.feedback enable row level security;

-- Yazan kişi kendini başkası gibi gösteremez: üye kendi kimliğiyle, ziyaretçi kimliksiz yazar.
create policy "Herkes geri bildirim gönderir"
  on public.feedback for insert to anon, authenticated
  with check (user_id is not distinct from (select auth.uid()) and not handled);
create policy "Yönetici geri bildirimleri görür"
  on public.feedback for select to authenticated using ((select public.is_admin()));
create policy "Yönetici geri bildirimi işaretler"
  on public.feedback for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

revoke all on public.feedback from anon, authenticated;
grant insert (email, message, page) on public.feedback to anon, authenticated;
grant select on public.feedback to authenticated;
grant update (handled) on public.feedback to authenticated;

-- ---------------------------------------------------------------- içe aktarma: örnek veri işareti

create or replace function public.admin_import(payload jsonb, file_name text default null)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_uni jsonb := payload -> 'university';
  v_call jsonb := payload -> 'call';
  v_rules jsonb := case when jsonb_typeof(payload -> 'rules') = 'array' then payload -> 'rules' else '[]'::jsonb end;
  v_listings jsonb := case when jsonb_typeof(payload -> 'listings') = 'array' then payload -> 'listings' else '[]'::jsonb end;
  v_item jsonb;
  v_prog jsonb;
  v_uni_id uuid;
  v_call_id uuid;
  v_prog_id uuid;
  v_inserted boolean;
  v_touched boolean;
  v_uni_new boolean;
  v_call_new boolean := false;
  n_program_new integer := 0;
  n_listing_new integer := 0;
  n_listing_updated integer := 0;
  n_listing_same integer := 0;
  n_rule integer := 0;
  v_summary jsonb;
begin
  if not public.is_admin() then
    raise exception 'Bu işlem yalnızca yöneticilere açık.' using errcode = '42501';
  end if;
  if jsonb_typeof(payload) is distinct from 'object' or jsonb_typeof(v_uni) is distinct from 'object' then
    raise exception 'Dosya biçimi tanınmadı.' using errcode = '22023';
  end if;

  -- Dosyada yazmayan üniversite bilgisi kayıtlı değeri silmez.
  insert into public.universities as u (slug, name, short_name, city, kind, website)
  values (v_uni ->> 'slug', v_uni ->> 'name', v_uni ->> 'short_name', v_uni ->> 'city', v_uni ->> 'kind', v_uni ->> 'website')
  on conflict (slug) do update set
    name = excluded.name,
    short_name = coalesce(excluded.short_name, u.short_name),
    city = coalesce(excluded.city, u.city),
    kind = coalesce(excluded.kind, u.kind),
    website = coalesce(excluded.website, u.website)
  returning u.id, (u.xmax = 0) into v_uni_id, v_uni_new;

  for v_item in select value from jsonb_array_elements(v_rules) loop
    insert into public.university_rules as r (university_id, institute, degree, details, notes, source_url)
    values (
      v_uni_id,
      coalesce(v_item ->> 'institute', ''),
      v_item ->> 'degree',
      coalesce(v_item -> 'details', '{}'::jsonb),
      v_item ->> 'notes',
      v_item ->> 'source_url'
    )
    on conflict (university_id, institute, degree) do update set
      details = excluded.details,
      notes = excluded.notes,
      source_url = excluded.source_url;
    n_rule := n_rule + 1;
  end loop;

  if jsonb_typeof(v_call) = 'object' then
    insert into public.calls as c (
      university_id, institute, academic_year, semester, title, application_start, application_end,
      timeline, notes, apply_url, source_url, source_checked_on, sample
    )
    values (
      v_uni_id,
      coalesce(v_call ->> 'institute', ''),
      (v_call ->> 'academic_year')::integer,
      v_call ->> 'semester',
      v_call ->> 'title',
      (v_call ->> 'application_start')::timestamptz,
      (v_call ->> 'application_end')::timestamptz,
      case when jsonb_typeof(v_call -> 'timeline') = 'array' then v_call -> 'timeline' else '[]'::jsonb end,
      v_call ->> 'notes',
      v_call ->> 'apply_url',
      v_call ->> 'source_url',
      (v_call ->> 'source_checked_on')::date,
      coalesce((v_call ->> 'sample')::boolean, false)
    )
    on conflict (university_id, institute, academic_year, semester) do update set
      title = excluded.title,
      application_start = excluded.application_start,
      application_end = excluded.application_end,
      timeline = excluded.timeline,
      notes = excluded.notes,
      apply_url = excluded.apply_url,
      source_url = excluded.source_url,
      source_checked_on = excluded.source_checked_on,
      sample = excluded.sample
    returning c.id, (c.xmax = 0) into v_call_id, v_call_new;

    for v_item in select value from jsonb_array_elements(v_listings) loop
      v_prog := v_item -> 'program';

      -- Dosyada yazmayan enstitü, alan ve adres kayıtlı değeri silmez.
      insert into public.programs as p (university_id, slug, name, institute, field, url)
      values (v_uni_id, v_prog ->> 'slug', v_prog ->> 'name', v_prog ->> 'institute', v_prog ->> 'field', v_prog ->> 'url')
      on conflict (university_id, slug) do update set
        name = excluded.name,
        institute = coalesce(excluded.institute, p.institute),
        field = coalesce(excluded.field, p.field),
        url = coalesce(excluded.url, p.url)
      returning p.id, (p.xmax = 0) into v_prog_id, v_inserted;
      if v_inserted then
        n_program_new := n_program_new + 1;
      end if;

      insert into public.listings as l (
        university_id, call_id, program_id, degree, mode, language, accepting, application_end,
        quota_total, ales_required, ales_say_min, ales_soz_min, ales_ea_min, gpa_min4, gpa_min100,
        lang_required, yds_min, details, source_url
      )
      values (
        v_uni_id,
        v_call_id,
        v_prog_id,
        v_item ->> 'degree',
        coalesce(v_item ->> 'mode', 'orgun'),
        coalesce(v_item ->> 'language', 'tr'),
        coalesce((v_item ->> 'accepting')::boolean, true),
        (v_item ->> 'application_end')::timestamptz,
        (v_item ->> 'quota_total')::integer,
        (v_item ->> 'ales_required')::boolean,
        (v_item ->> 'ales_say_min')::numeric,
        (v_item ->> 'ales_soz_min')::numeric,
        (v_item ->> 'ales_ea_min')::numeric,
        (v_item ->> 'gpa_min4')::numeric,
        (v_item ->> 'gpa_min100')::numeric,
        (v_item ->> 'lang_required')::boolean,
        (v_item ->> 'yds_min')::numeric,
        coalesce(v_item -> 'details', '{}'::jsonb),
        v_item ->> 'source_url'
      )
      on conflict (call_id, program_id, degree, mode, language) do update set
        accepting = excluded.accepting,
        application_end = excluded.application_end,
        quota_total = excluded.quota_total,
        ales_required = excluded.ales_required,
        ales_say_min = excluded.ales_say_min,
        ales_soz_min = excluded.ales_soz_min,
        ales_ea_min = excluded.ales_ea_min,
        gpa_min4 = excluded.gpa_min4,
        gpa_min100 = excluded.gpa_min100,
        lang_required = excluded.lang_required,
        yds_min = excluded.yds_min,
        details = excluded.details,
        source_url = excluded.source_url
      -- Değişmeyen satırın güncellenme zamanı korunur (touch_if_changed); değişenler bu işlemin zamanını taşır.
      returning (l.xmax = 0), (l.updated_at = now()) into v_inserted, v_touched;
      if v_inserted then
        n_listing_new := n_listing_new + 1;
      elsif v_touched then
        n_listing_updated := n_listing_updated + 1;
      else
        n_listing_same := n_listing_same + 1;
      end if;
    end loop;
  elsif jsonb_array_length(v_listings) > 0 then
    raise exception 'İlanların hangi döneme ait olduğu yazılmamış.' using errcode = '22023';
  end if;

  v_summary := jsonb_build_object(
    'university_new', v_uni_new,
    'call_new', v_call_new,
    'programs_new', n_program_new,
    'listings_new', n_listing_new,
    'listings_updated', n_listing_updated,
    'listings_unchanged', n_listing_same,
    'rules', n_rule
  );

  insert into public.imports (university_id, call_id, file_name, summary, payload)
  values (v_uni_id, v_call_id, left(file_name, 200), v_summary, payload);

  return v_summary || jsonb_build_object('university_id', v_uni_id, 'call_id', v_call_id);
end;
$$;
