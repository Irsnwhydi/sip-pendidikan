-- Optimasi kinerja: indeks tambahan. Aman dijalankan berulang dan TIDAK mengubah atau menghapus data.
-- Jalankan di Supabase SQL Editor (New query -> tempel -> Run).
create index if not exists idx_year_data_ta on public.school_year_data (tahun_ajaran);
create index if not exists idx_forms_status on public.pendataan_forms (status);
create index if not exists idx_events_at on public.pendataan_events (at desc);
analyze public.school_year_data;
analyze public.pendataan_forms;
