-- 103: sửa lỗi "View / View 3N đứng yên" — sales.refresh_video_views() không chạy được qua API.
--
-- Nguyên nhân: refresh_video_views() gọi refresh_channel_market() trước; hàm này quét ngôn ngữ của ~58.000 bài (365 ngày) bằng regex → ~10,7 giây,
-- vượt giới hạn thời gian câu lệnh của kết nối API (8 giây) → lỗi bị bỏ qua (app chỉ ghi vào kết quả), nên bảng sales.video_views_daily KHÔNG được dựng lại
-- từ 21/11/2026 (lần chạy tay migration 102 không bị giới hạn thời gian) → cột View / View 3N không thấy lượt xem mới (K0002: video 526 nghìn view chỉ +10).
--
-- Cách sửa: chỉ đọc 300 ký tự đầu mỗi bài và 180 ngày gần nhất (~2 giây). Kênh KHÔNG có đủ bài gần đây (< 3 bài trong 180 ngày) thì giữ phân loại ngôn ngữ cũ
-- (vd kênh tiếng Nhật đã ngừng đăng vẫn là nước ngoài) thay vì rơi về "trong nước". Phần còn lại GIỐNG HỆT 102 (đặt tay > team > tên kênh > ngôn ngữ bài > mặc định).
-- An toàn chạy lại nhiều lần. Chạy xong gọi:  select sales.refresh_video_views();   (dựng lại View / View 3N ngay)

create or replace function sales.refresh_channel_market()
returns jsonb
language plpgsql
as $$
declare v_rows int; v_intl int;
begin
  perform pg_advisory_xact_lock(8900004);
  create temp table _cm on commit drop as
  with lang as (
    select p.channel_id, count(*) as n,
           avg((left(p.message, 300) ~ '[฀-๿぀-ヿ一-鿿가-힯]')::int) as p_nn,
           avg((left(p.message, 300) ~ '[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]')::int) as p_dau
    from social.posts p
    where p.published_at >= now() - interval '180 days' and p.message is not null and p.message <> ''
    group by p.channel_id)
  select c.id as channel_id,
    case when c.market is not null then c.market
         when t.name in ('Thái Lan', 'Mỹ', 'Nhật Bản', 'Global') then 'intl'
         when c.name ~ '[฀-๿぀-ヿ一-鿿가-힯]' or coalesce(c.username, '') ~ '[฀-๿぀-ヿ一-鿿가-힯]' then 'intl'
         when l.n >= 3 and l.p_nn >= 0.5 then 'intl'
         when l.n >= 3 and l.p_dau < 0.2 then 'intl'
         when coalesce(l.n, 0) < 3 and o.source in ('script', 'non_vietnamese') then o.market   -- ít bài gần đây: giữ phân loại ngôn ngữ cũ
         else 'vn' end as market,
    case when c.market is not null then 'manual'
         when t.name in ('Thái Lan', 'Mỹ', 'Nhật Bản', 'Global') then 'team'
         when c.name ~ '[฀-๿぀-ヿ一-鿿가-힯]' or coalesce(c.username, '') ~ '[฀-๿぀-ヿ一-鿿가-힯]' then 'name'
         when l.n >= 3 and l.p_nn >= 0.5 then 'script'
         when l.n >= 3 and l.p_dau < 0.2 then 'non_vietnamese'
         when coalesce(l.n, 0) < 3 and o.source in ('script', 'non_vietnamese') then o.source
         else 'default' end as source
  from social.channels c
  left join core.teams t on t.id = c.team_id
  left join lang l on l.channel_id = c.id
  left join sales.channel_market o on o.channel_id = c.id;
  delete from sales.channel_market where true;   -- Supabase bật pg_safeupdate: DELETE bắt buộc có WHERE
  insert into sales.channel_market (channel_id, market, source) select channel_id, market, source from _cm;
  get diagnostics v_rows = row_count;
  select count(*) into v_intl from sales.channel_market where market = 'intl';
  return jsonb_build_object('rows', v_rows, 'intl', v_intl, 'vn', v_rows - v_intl);
end
$$;

do $$
begin
  execute 'grant execute on function sales.refresh_channel_market() to service_role';
  execute 'revoke all on function sales.refresh_channel_market() from anon, authenticated, public';
end $$;
