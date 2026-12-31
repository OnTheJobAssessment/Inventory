-- Jalankan sekali di Supabase SQL Editor (aman diulang).
begin;

alter table stock_movements add column if not exists created_by_nama text;
update stock_movements m set created_by_nama = p.nama
  from profiles p where p.id = m.created_by and m.created_by_nama is null;
-- user yang pernah transaksi tetap bisa dihapus, namanya tetap tersimpan
alter table stock_movements drop constraint if exists stock_movements_created_by_fkey;
alter table stock_movements add constraint stock_movements_created_by_fkey
  foreign key (created_by) references auth.users(id) on delete set null;

create or replace function public.catat_mutasi(
  p_item bigint, p_gudang bigint, p_tipe text, p_jumlah int,
  p_tujuan bigint default null, p_bukti text default null, p_ket text default null
) returns int language plpgsql security definer set search_path = public as $$
declare me profiles%rowtype; lama int; baru int;
begin
  select * into me from profiles where id = auth.uid();
  if me.id is null then raise exception 'Silakan login ulang.'; end if;
  if p_tipe is null or p_tipe not in ('masuk','keluar','adjustment','transfer') then
    raise exception 'Jenis transaksi tidak valid.'; end if;
  if p_jumlah is null or p_jumlah < 0 or (p_jumlah = 0 and p_tipe <> 'adjustment') then
    raise exception 'Jumlah tidak valid.'; end if;
  if me.role is distinct from 'admin' then
    if me.warehouse_id is distinct from p_gudang then raise exception 'Bukan gudang Anda.'; end if;
    if not (me.role = 'staff_gudang' and p_tipe <> 'transfer'
            or me.role = 'frontliner' and p_tipe = 'keluar') then
      raise exception 'Role Anda tidak boleh melakukan transaksi ini.'; end if;
  end if;
  if p_tipe = 'transfer' and (p_tujuan is null or p_tujuan = p_gudang) then
    raise exception 'Gudang tujuan tidak valid.'; end if;

  insert into stock (posm_item_id, warehouse_id, jumlah) values (p_item, p_gudang, 0)
    on conflict (posm_item_id, warehouse_id) do nothing;
  if p_tipe = 'transfer' then
    insert into stock (posm_item_id, warehouse_id, jumlah) values (p_item, p_tujuan, 0)
      on conflict (posm_item_id, warehouse_id) do nothing;
  end if;
  -- kunci baris dengan urutan tetap supaya tidak saling menimpa
  perform 1 from stock where posm_item_id = p_item and warehouse_id in (p_gudang, p_tujuan)
    order by warehouse_id for update;

  select jumlah into lama from stock where posm_item_id = p_item and warehouse_id = p_gudang;
  baru := case p_tipe when 'masuk' then lama + p_jumlah
                      when 'adjustment' then p_jumlah else lama - p_jumlah end;
  if baru < 0 then raise exception 'Stok tidak cukup. Stok saat ini: %.', lama; end if;

  update stock set jumlah = baru where posm_item_id = p_item and warehouse_id = p_gudang;
  if p_tipe = 'transfer' then
    update stock set jumlah = jumlah + p_jumlah where posm_item_id = p_item and warehouse_id = p_tujuan;
  end if;
  insert into stock_movements (posm_item_id, warehouse_id, warehouse_tujuan_id, tipe, jumlah,
    nomor_bukti, keterangan, created_by, created_by_nama, created_at)
  values (p_item, p_gudang, case when p_tipe = 'transfer' then p_tujuan end, p_tipe, p_jumlah,
    p_bukti, p_ket, me.id, me.nama, clock_timestamp());
  return baru;
end $$;

create or replace function public.rekap_stok(p_dari date, p_sampai date, p_gudang bigint default null)
returns table (kode text, nama text, kategori text, satuan text, gudang text,
  awal bigint, masuk bigint, trf_masuk bigint, keluar bigint, trf_keluar bigint, adj bigint, akhir bigint)
language sql stable security definer set search_path = public as $$
with me as (select role, warehouse_id from profiles where id = auth.uid()),
m as (
  select id, posm_item_id i, warehouse_id w, tipe jenis, jumlah n, created_at t
    from stock_movements where tipe <> 'transfer'
  union all select id, posm_item_id, warehouse_id, 'trf_keluar', jumlah, created_at
    from stock_movements where tipe = 'transfer'
  union all select id, posm_item_id, warehouse_tujuan_id, 'trf_masuk', jumlah, created_at
    from stock_movements where tipe = 'transfer'
),
g as (select *, count(*) filter (where jenis = 'adjustment') over (partition by i, w order by t, id) grp from m),
s as (select *, sum(case when jenis in ('keluar','trf_keluar') then -n else n end)
        over (partition by i, w, grp order by t, id) saldo from g),
d as (select *, saldo - coalesce(lag(saldo) over (partition by i, w order by t, id), 0) delta,
        (t at time zone 'Asia/Jakarta')::date tgl from s),
r as (
  select d.i, d.w,
    coalesce(sum(delta) filter (where tgl < p_dari), 0)::bigint awal,
    coalesce(sum(n) filter (where tgl >= p_dari and jenis = 'masuk'), 0) masuk,
    coalesce(sum(n) filter (where tgl >= p_dari and jenis = 'trf_masuk'), 0) trf_masuk,
    coalesce(sum(n) filter (where tgl >= p_dari and jenis = 'keluar'), 0) keluar,
    coalesce(sum(n) filter (where tgl >= p_dari and jenis = 'trf_keluar'), 0) trf_keluar,
    coalesce(sum(delta) filter (where tgl >= p_dari and jenis = 'adjustment'), 0)::bigint adj,
    coalesce(sum(delta), 0)::bigint akhir
  from d, me
  where tgl <= p_sampai
    and (me.role = 'admin' and (p_gudang is null or d.w = p_gudang)
         or me.role = 'staff_gudang' and d.w = me.warehouse_id)
  group by d.i, d.w
)
select p.kode_posm, p.nama, c.nama, p.satuan, wh.nama_gudang,
  r.awal, r.masuk, r.trf_masuk, r.keluar, r.trf_keluar, r.adj, r.akhir
from r join posm_items p on p.id = r.i left join categories c on c.id = p.kategori_id
  join warehouses wh on wh.id = r.w
order by wh.nama_gudang, p.nama
$$;

revoke execute on function public.catat_mutasi(bigint,bigint,text,int,bigint,text,text) from public, anon;
revoke execute on function public.rekap_stok(date,date,bigint) from public, anon;
grant execute on function public.catat_mutasi(bigint,bigint,text,int,bigint,text,text) to authenticated;
grant execute on function public.rekap_stok(date,date,bigint) to authenticated;

-- stok & riwayat sekarang HANYA bisa diubah lewat catat_mutasi
drop policy if exists "insert stock" on stock;
drop policy if exists "update stock" on stock;
drop policy if exists "delete stock" on stock;
drop policy if exists "insert stock_movements" on stock_movements;
drop policy if exists "admin update stock_movements" on stock_movements;
drop policy if exists "admin delete stock_movements" on stock_movements;
commit;
