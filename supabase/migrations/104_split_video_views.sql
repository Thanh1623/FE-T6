-- 104: refresh_video_views() KHÔNG còn gọi refresh_channel_market() bên trong.
--
-- Sau migration 103 (quét ngôn ngữ còn ~2 giây), hàm gộp vẫn vượt giới hạn 8 giây của kết nối API khi database bận (quét ngôn ngữ ~2 giây + gom view ~2 giây
-- + xoá/ghi lại ~13.000 dòng) → "canceling statement due to statement timeout", bảng sales.video_views_daily vẫn không được dựng lại (kiểm tra 23/11/2026).
-- Tách thành HAI lệnh gọi riêng, mỗi lệnh dưới 8 giây: app gọi refresh_channel_market() trước rồi refresh_video_views() (src/lib/video-daily.ts).
-- Chạy xong file này, chạy tiếp từng lệnh:   select sales.refresh_channel_market();   rồi   select sales.refresh_video_views();
-- An toàn chạy lại nhiều lần.

create or replace function sales.refresh_video_views()
returns jsonb
language plpgsql
as $$
declare v_rows int; v_total bigint;
begin
  perform pg_advisory_xact_lock(8900003);   -- hai lượt dựng chồng nhau: khoá xếp nối đuôi (giống refresh_video_daily)
  delete from sales.video_views_daily where true;
  insert into sales.video_views_daily (day, code, team, market, views)
  with snap as (
    select pd.post_id, pd.date, pd.views, f.day as pub_day, f.channel_id, f.codes,
           lag(pd.views) over (partition by pd.post_id order by pd.date) as prev_views,
           row_number() over (partition by pd.post_id order by pd.date) as rn
    from social.post_daily pd join sales.video_fact f on f.post_id = pd.post_id),
  inc as (
    select s.post_id, s.date as day, s.channel_id, s.codes,
           case when s.rn = 1 then (case when s.pub_day >= s.date - 1 then s.views else 0 end)
                else greatest(0, s.views - s.prev_views) end as d
    from snap s)
  select i.day, c.code, coalesce(t.name, ''), coalesce(m.market, 'vn'), sum(i.d)::bigint
  from inc i
  join social.channels ch on ch.id = i.channel_id and ch.is_active
  left join core.teams t on t.id = ch.team_id
  left join sales.channel_market m on m.channel_id = i.channel_id
  cross join lateral unnest(i.codes) as c(code)
  where i.d > 0
  group by i.day, c.code, coalesce(t.name, ''), coalesce(m.market, 'vn');
  get diagnostics v_rows = row_count;
  select coalesce(sum(views), 0) into v_total from sales.video_views_daily;
  return jsonb_build_object('rows', v_rows, 'views', v_total);
end
$$;

do $$
begin
  execute 'grant execute on function sales.refresh_video_views() to service_role';
  execute 'revoke all on function sales.refresh_video_views() from anon, authenticated, public';
end $$;
