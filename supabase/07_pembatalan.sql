-- Jalankan setelah 06 (aman diulang). Transaksi batal dipindah ke tabel terpisah,
-- jadi rekap, kartu stok, dan dashboard otomatis tidak menghitungnya.
begin;
create table if not exists stock_movements_batal (
  like stock_movements,
  dibatalkan_at timestamptz not null,
  dibatalkan_oleh text,
  alasan text not null,
  primary key (id),
  foreign key (posm_item_id) references posm_items(id),
  foreign key (warehouse_id) references warehouses(id),
  foreign key (warehouse_tujuan_id) references warehouses(id)
);
alter table stock_movements_batal enable row level security;
drop policy if exists "select batal" on stock_movements_batal;
create policy "select batal" on stock_movements_batal for select
  using (is_admin() or warehouse_id = my_warehouse_id() or warehouse_tujuan_id = my_warehouse_id());

create or replace function public.batalkan_mutasi(p_id bigint, p_alasan text)
returns void language plpgsql security definer set search_path = public as $$
declare me profiles%rowtype; m stock_movements%rowtype; r record; baru int;
begin
  select * into me from profiles where id = auth.uid();
  if me.role is distinct from 'admin' then raise exception 'Hanya admin yang bisa membatalkan.'; end if;
  if coalesce(trim(p_alasan), '') = '' then raise exception 'Alasan wajib diisi.'; end if;
  select * into m from stock_movements where id = p_id for update;
  if m.id is null then raise exception 'Transaksi tidak ditemukan atau sudah dibatalkan.'; end if;
  if m.tipe = 'adjustment' then
    raise exception 'Adjustment tidak bisa dibatalkan. Buat adjustment baru dengan jumlah yang benar.'; end if;

  perform 1 from stock where posm_item_id = m.posm_item_id
    and warehouse_id in (m.warehouse_id, m.warehouse_tujuan_id) order by warehouse_id for update;

  for r in
    select m.warehouse_id w, case when m.tipe = 'masuk' then -m.jumlah else m.jumlah end delta
    union all select m.warehouse_tujuan_id, -m.jumlah where m.tipe = 'transfer'
  loop
    -- kalau sesudahnya sudah ada adjustment (hitung fisik), stok sekarang tidak diubah
    continue when exists (select 1 from stock_movements a where a.tipe = 'adjustment'
      and a.posm_item_id = m.posm_item_id and a.warehouse_id = r.w
      and (a.created_at, a.id) > (m.created_at, m.id));
    update stock set jumlah = jumlah + r.delta
      where posm_item_id = m.posm_item_id and warehouse_id = r.w returning jumlah into baru;
    if baru is null or baru < 0 then
      raise exception 'Tidak bisa dibatalkan: stok akan menjadi minus (barang sudah terpakai).'; end if;
  end loop;

  insert into stock_movements_batal select m.*, now(), me.nama, trim(p_alasan);
  delete from stock_movements where id = m.id;
end $$;
revoke execute on function public.batalkan_mutasi(bigint, text) from public, anon;
grant execute on function public.batalkan_mutasi(bigint, text) to authenticated;
commit;
