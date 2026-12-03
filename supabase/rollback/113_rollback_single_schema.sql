-- ĐẢO NGƯỢC 113: đưa mọi thứ từ schema fbtraffic về 5 schema cũ (core, social, sales, rnd, private) theo bảng nguồn gốc fbtraffic._origin_113.
-- CHỈ chạy khi cần quay lại (KHÔNG nằm trong chuỗi migration thường). Xong: bỏ biến DB_SCHEMA trên Vercel (hoặc để trống) rồi deploy lại; trả danh sách schema API về core, social, sales, rnd.
-- Dữ liệu ghi mới sau 113 vẫn nằm trong các bảng (chỉ đổi chỗ), không mất.

do $$
declare r record; v_def text; v_new text; q record; n int := 0;
begin
  if not exists (select 1 from pg_class where relnamespace = 'fbtraffic'::regnamespace and relname = '_origin_113') then
    raise exception 'Không có fbtraffic._origin_113 — không thể đảo ngược tự động';
  end if;
  for r in select distinct origin from fbtraffic._origin_113 loop
    execute format('create schema if not exists %I', r.origin);
    execute format('grant usage on schema %I to service_role', r.origin);
  end loop;

  -- bảng / view / dãy số về chỗ cũ
  for r in select name, origin from fbtraffic._origin_113 where kind = 'rel' order by (select (c.relkind = 'S') from pg_class c where c.relnamespace = 'fbtraffic'::regnamespace and c.relname = name), origin, name loop
    execute format('alter %s fbtraffic.%I set schema %I',
      (select case c.relkind when 'v' then 'view' when 'm' then 'materialized view' when 'S' then 'sequence' when 'f' then 'foreign table' else 'table' end
       from pg_class c where c.relnamespace = 'fbtraffic'::regnamespace and c.relname = r.name), r.name, r.origin);
    n := n + 1;
  end loop;

  -- hàm về chỗ cũ
  for r in select ident, name, origin from fbtraffic._origin_113 where kind = 'fn' order by origin, ident loop
    execute format('alter %s fbtraffic.%s set schema %I',
      (select case p.prokind when 'p' then 'procedure' else 'function' end from pg_proc p where p.pronamespace = 'fbtraffic'::regnamespace and p.proname = r.name
         and format('%I(%s)', p.proname, pg_get_function_identity_arguments(p.oid)) = r.ident limit 1), r.ident, r.origin);
  end loop;

  -- thân hàm: fbtraffic.<tên> → <schema cũ>.<tên>
  for r in select p.oid from pg_proc p join pg_namespace s on s.oid = p.pronamespace
           where s.nspname in (select distinct origin from fbtraffic._origin_113) and p.prokind in ('f', 'p') loop
    v_def := pg_get_functiondef(r.oid); v_new := v_def;
    for q in select distinct o.name, o.origin from fbtraffic._origin_113 o where v_def ~ ('fbtraffic\.' || o.name || '(?![a-z0-9_])') loop
      v_new := regexp_replace(v_new, '(?<![a-z0-9_"])fbtraffic\.' || q.name || '(?![a-z0-9_])', q.origin || '.' || q.name, 'g');
    end loop;
    if v_new <> v_def then execute v_new; end if;
  end loop;

  drop table fbtraffic._origin_113;
  drop schema fbtraffic;   -- không CASCADE: còn sót thứ gì thì báo lỗi
  raise notice 'Đã đưa % đối tượng về schema cũ', n;
end
$$;

notify pgrst, 'reload schema';
-- alter role authenticator set pgrst.db_schemas = 'public, graphql_public, core, social, sales, rnd'; notify pgrst, 'reload config';
