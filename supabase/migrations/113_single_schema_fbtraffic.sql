-- 113: GOM 5 schema (core, social, sales, rnd, private) VỀ MỘT SCHEMA "fbtraffic". CHẠY TAY trong Supabase SQL Editor, MỘT LẦN, vào GIỜ VẮNG (xem docs/CHUYEN-SCHEMA-FBTRAFFIC.md).
-- Vì sao (3/12/2026): chuyển dữ liệu về Supabase Pro DÙNG CHUNG với dự án khác — chỉ nhận MỘT schema riêng của dự án này, gọn, không đụng schema của dự án khác.
-- Cách làm: DI CHUYỂN (ALTER ... SET SCHEMA) chứ KHÔNG sao chép → dữ liệu, chỉ mục, ràng buộc, trigger, RLS, quyền, dãy số giữ nguyên, không tốn thêm dung lượng, xong trong vài giây.
--   • Bảng / view / dãy số: ALTER ... SET SCHEMA (bảng tên không trùng nhau giữa các schema — đã kiểm 64 bảng, 71 hàm).
--   • Hàm: chuyển schema rồi tạo lại thân hàm với tên schema cũ đổi thành fbtraffic (mọi hàm đều gọi bằng tên đầy đủ vì search_path rỗng).
--   • Ghi lại nguồn gốc từng đối tượng ở fbtraffic._origin_113 → có 113_rollback_single_schema.sql đưa mọi thứ về như cũ.
--   • Schema chỉ cấp quyền cho service_role (như các schema cũ): anon / authenticated KHÔNG chạm được dù schema có nằm trong danh sách API. Mọi bảng đều đã bật RLS, bảng token (private.*) giữ nguyên quyền.
-- SAU KHI CHẠY (ngay, trong cùng phiên làm việc): chạy tiếp mục "BƯỚC SAU" ở cuối file và đặt biến DB_SCHEMA=fbtraffic trên Vercel (rồi deploy lại) — trong lúc đó web báo lỗi vài phút.

do $$
declare
  v_old text[] := array['core', 'social', 'sales', 'rnd', 'private'];
  r record; v_def text; v_new text; v_ident text; n_rel int := 0; n_fn int := 0; n_rw int := 0;
begin
  if not exists (select 1 from pg_namespace where nspname = any (v_old)) then
    raise notice '113: các schema cũ không còn — đã chạy rồi, bỏ qua';
    return;
  end if;
  if exists (select 1 from pg_namespace where nspname = 'fbtraffic') then
    raise exception '113: schema fbtraffic đã có sẵn nhưng schema cũ vẫn còn — dừng để kiểm tra tay';
  end if;

  create schema fbtraffic;
  grant usage on schema fbtraffic to service_role;
  create table fbtraffic._origin_113 (kind text not null, name text not null, ident text not null, origin text not null, primary key (kind, origin, ident));
  alter table fbtraffic._origin_113 enable row level security;
  revoke all on fbtraffic._origin_113 from public;

  -- 1) bảng / bảng phân vùng / view / view vật chất / bảng ngoài / dãy số đứng riêng (dãy số gắn với cột đi theo bảng)
  for r in
    select n.nspname as sch, c.relname as nm, c.relkind as k from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = any (v_old) and c.relkind in ('r', 'p', 'v', 'm', 'f', 'S')
      and not (c.relkind = 'S' and exists (select 1 from pg_depend d where d.objid = c.oid and d.classid = 'pg_class'::regclass and d.deptype in ('a', 'i')))
    order by (c.relkind = 'S'), n.nspname, c.relname
  loop
    if exists (select 1 from pg_class c2 where c2.relnamespace = 'fbtraffic'::regnamespace and c2.relname = r.nm) then
      raise exception '113: trùng tên % giữa các schema — dừng', r.nm;
    end if;
    insert into fbtraffic._origin_113 values ('rel', r.nm, r.nm, r.sch);
    execute format('alter %s %I.%I set schema fbtraffic',
      case r.k when 'v' then 'view' when 'm' then 'materialized view' when 'S' then 'sequence' when 'f' then 'foreign table' else 'table' end, r.sch, r.nm);
    n_rel := n_rel + 1;
  end loop;

  -- 2) hàm / thủ tục: chuyển schema trước (trigger và quyền giữ nguyên), thân hàm tạo lại ở bước 3
  for r in
    select p.oid, n.nspname as sch, p.proname as nm, pg_get_function_identity_arguments(p.oid) as args
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = any (v_old) and p.prokind in ('f', 'p') order by 2, 3, 4
  loop
    v_ident := format('%I(%s)', r.nm, r.args);
    if exists (select 1 from pg_proc p2 where p2.pronamespace = 'fbtraffic'::regnamespace and p2.proname = r.nm and pg_get_function_identity_arguments(p2.oid) = r.args) then
      raise exception '113: trùng hàm % giữa các schema — dừng', v_ident;
    end if;
    insert into fbtraffic._origin_113 values ('fn', r.nm, v_ident, r.sch);
    execute format('alter %s %I.%s set schema fbtraffic', case (select prokind from pg_proc where oid = r.oid) when 'p' then 'procedure' else 'function' end, r.sch, v_ident);
    n_fn := n_fn + 1;
  end loop;

  -- 3) tạo lại thân hàm: tên schema cũ → fbtraffic (chỉ khi có đổi)
  for r in select p.oid from pg_proc p where p.pronamespace = 'fbtraffic'::regnamespace and p.prokind in ('f', 'p') order by p.proname, p.oid loop
    v_def := pg_get_functiondef(r.oid);
    v_new := regexp_replace(v_def, '(?<![a-z0-9_"])(core|social|sales|rnd|private)\.(?=[a-z_"])', 'fbtraffic.', 'g');
    if v_new <> v_def then execute v_new; n_rw := n_rw + 1; end if;
  end loop;

  -- 4) bỏ schema cũ (không CASCADE: còn sót thứ gì thì lệnh báo lỗi và TOÀN BỘ việc này bị huỷ, không để lại trạng thái dở dang)
  drop schema core; drop schema social; drop schema sales; drop schema rnd; drop schema private;
  raise notice '113: đã chuyển % bảng/view/dãy số, % hàm (% hàm viết lại thân)', n_rel, n_fn, n_rw;
end
$$;

notify pgrst, 'reload schema';

-- ===== BƯỚC SAU (chạy riêng sau khi lệnh trên xong; thay danh sách nếu API đang mở thêm schema khác) =====
--   alter role authenticator set pgrst.db_schemas = 'public, graphql_public, fbtraffic';
--   notify pgrst, 'reload config';
--   notify pgrst, 'reload schema';
-- (Hoặc: Dashboard → Settings → API → Exposed schemas: thêm fbtraffic, bỏ core / social / sales / rnd.)
-- Rồi: Vercel → Settings → Environment Variables → DB_SCHEMA = fbtraffic (Production + Preview) → Redeploy. Máy local: thêm DB_SCHEMA=fbtraffic vào .env.local.
