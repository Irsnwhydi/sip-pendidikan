-- SIP Pendidikan Kota Pontianak: skema database (PostgreSQL / Supabase)
-- Jalankan sekali di Supabase: SQL Editor -> New query -> tempel -> Run.
-- Seluruh akses data dilakukan dari server aplikasi (koneksi database langsung).
-- RLS diaktifkan tanpa kebijakan sehingga API publik Supabase (anon/authenticated) tidak dapat membaca tabel ini.

create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  npsn text unique check (npsn is null or npsn ~ '^[0-9]{8}$'),
  nama text not null,
  bentuk text not null check (bentuk in ('KB','TPA','SPS','TK','SD','SMP','PKBM','SKB')),
  jenjang text not null check (jenjang in ('PAUD/TK','SD/MI','SMP/MTs','PKBM')),
  status text not null check (status in ('Negeri','Swasta')),
  alamat text not null default '',
  kecamatan text not null check (kecamatan in ('Pontianak Barat','Pontianak Kota','Pontianak Selatan','Pontianak Tenggara','Pontianak Timur','Pontianak Utara')),
  kelurahan text,
  kode_pos text check (kode_pos is null or kode_pos ~ '^[0-9]{5}$'),
  lat double precision,
  lng double precision,
  kepala_sekolah text,
  akreditasi text not null default 'Belum' check (akreditasi in ('A','B','C','Belum')),
  tmt_akreditasi date,
  tahun_berdiri integer,
  telepon text,
  email text,
  fasilitas jsonb not null default '{}'::jsonb,
  pendataan_disetujui timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint koordinat_lengkap check ((lat is null) = (lng is null))
);
create index if not exists idx_schools_kecamatan on public.schools (kecamatan);
create index if not exists idx_schools_jenjang on public.schools (jenjang);

-- Data per sekolah per tahun ajaran (peserta didik per kelas, guru, tendik, rombel).
create table if not exists public.school_year_data (
  school_id uuid not null references public.schools(id) on delete cascade,
  tahun_ajaran text not null check (tahun_ajaran ~ '^[0-9]{4}/[0-9]{4}$'),
  per_kelas jsonb not null default '[]'::jsonb,
  jumlah_rombel integer not null default 0,
  guru integer not null default 0,
  guru_asn integer,
  guru_non_asn integer,
  sertifikasi integer,
  tendik integer not null default 0,
  peserta_didik_baru integer,
  lulus integer,
  mutasi integer,
  putus_sekolah integer,
  mengulang integer,
  disabilitas integer,
  sumber text not null default 'dapodik' check (sumber in ('dapodik','pendataan')),
  updated_at timestamptz not null default now(),
  primary key (school_id, tahun_ajaran)
);

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  bidang text not null,
  tahun integer not null,
  penanggung_jawab text not null,
  target text not null,
  indikator text not null,
  status text not null check (status in ('Perencanaan','Belum Dimulai','Sedang Berjalan','Selesai','Ditunda')),
  progres integer not null default 0 check (progres between 0 and 100),
  created_at timestamptz not null default now()
);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  tahun integer not null,
  kategori text not null,
  pagu bigint not null default 0 check (pagu >= 0),
  rencana bigint not null default 0 check (rencana >= 0),
  realisasi bigint not null default 0 check (realisasi >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.monitoring_records (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  periode text not null,
  target numeric not null check (target >= 0),
  realisasi numeric not null check (realisasi >= 0),
  indikator text not null,
  status text not null check (status in ('Tercapai','Sesuai Rencana','Perlu Perhatian','Terlambat')),
  catatan_evaluasi text not null default '',
  tanggal date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  kategori text not null check (kategori in ('data','program','anggaran','sistem')),
  judul text not null,
  pesan text not null,
  waktu timestamptz not null default now(),
  dibaca boolean not null default false,
  href text
);

create table if not exists public.activity_logs (
  id bigserial primary key,
  waktu timestamptz not null default now(),
  pengguna text not null,
  aksi text not null,
  modul text not null,
  detail text not null
);

create table if not exists public.app_settings (
  id integer primary key check (id = 1),
  data jsonb not null
);

-- Pendataan sekolah melalui link formulir
create table if not exists public.pendataan_forms (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null unique references public.schools(id) on delete cascade,
  token_version integer not null default 1,
  status text not null check (status in ('Belum Dikirim','Menunggu Pengisian','Sedang Diisi','Sudah Dikirim','Menunggu Verifikasi','Perlu Perbaikan','Disetujui')),
  progress integer not null default 0,
  contact_wa text not null default '',
  contact_email text not null default '',
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  sent_via text,
  expires_at timestamptz not null,
  opened_at timestamptz,
  last_saved_at timestamptz,
  submitted_at timestamptz,
  verified_at timestamptz,
  revision_note text,
  revision_count integer not null default 0,
  draft_json jsonb,
  submitted_json jsonb
);

create table if not exists public.pendataan_events (
  id bigserial primary key,
  form_id uuid not null references public.pendataan_forms(id) on delete cascade,
  at timestamptz not null default now(),
  actor text not null check (actor in ('admin','sekolah','sistem')),
  type text not null,
  detail text not null
);
create index if not exists idx_events_form on public.pendataan_events (form_id, id);

-- Keamanan: aktifkan RLS tanpa kebijakan (akses hanya lewat server aplikasi).
alter table public.schools enable row level security;
alter table public.school_year_data enable row level security;
alter table public.programs enable row level security;
alter table public.budgets enable row level security;
alter table public.monitoring_records enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;
alter table public.app_settings enable row level security;
alter table public.pendataan_forms enable row level security;
alter table public.pendataan_events enable row level security;

-- Indeks kinerja
create index if not exists idx_year_data_ta on public.school_year_data (tahun_ajaran);
create index if not exists idx_forms_status on public.pendataan_forms (status);
create index if not exists idx_events_at on public.pendataan_events (at desc);
