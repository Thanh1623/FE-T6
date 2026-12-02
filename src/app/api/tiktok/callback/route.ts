import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { exchangeCode, getUser, tiktokConfigured } from "@/lib/tiktok/api";
import { nestPost, nestTiktokEnabled } from "@/lib/nest";
import { saveTiktokChannel } from "@/lib/tiktok-mut";

// GET /api/tiktok/callback?code=…&state=… — TikTok gọi lại sau khi chủ tài khoản đồng ý.
// Lưu kênh (platform tiktok, gán team) + access/refresh token (schema private). Dữ liệu về ở lần đồng bộ kế tiếp.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const done = (q: string) => {
    const res = NextResponse.redirect(new URL(`/team?${q}`, req.url));
    res.cookies.delete({ name: "tt_state", path: "/api/tiktok" });
    return res;
  };
  const fail = (msg: string) => done(`tiktok_error=${encodeURIComponent(msg)}`);

  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/login", req.url));
  if (!tiktokConfigured()) return fail("Chưa cấu hình TikTok");
  if (url.searchParams.get("error")) return fail(`TikTok từ chối: ${url.searchParams.get("error_description") ?? url.searchParams.get("error")}`);

  const code = url.searchParams.get("code"), state = url.searchParams.get("state");
  // Giá trị cookie bị mã hoá URL (dấu "|" thành "%7C") → phải giải mã trước khi tách
  const cookieRaw = req.headers.get("cookie")?.match(/(?:^|;\s*)tt_state=([^;]+)/)?.[1] ?? "";
  let decoded = "";
  try { decoded = decodeURIComponent(cookieRaw); } catch { /* cookie hỏng → coi như không có */ }
  const [nonce, teamId, uid] = decoded.split("|");
  if (!code || !state) return fail("TikTok không trả mã xác nhận — thử kết nối lại");
  // Cookie chống giả mạo được đặt lúc bấm "Kết nối TikTok" — phải bấm và nhận callback trên CÙNG một địa chỉ web
  if (!nonce || !teamId) return fail(`Không thấy phiên kết nối (cookie) tại ${url.host}. Hãy bấm "Kết nối TikTok" ngay trên địa chỉ này và dùng đúng địa chỉ trong TIKTOK_REDIRECT_URI; không tải lại trang callback, không để quá 10 phút`);
  if (state !== nonce) return fail("Mã phiên không khớp — bấm Kết nối TikTok lại từ đầu");
  if (uid !== user.id) return fail("Tài khoản đăng nhập app đã thay đổi giữa chừng — đăng nhập lại rồi kết nối lại");

  try {
    const tok = await exchangeCode(code);
    const info = await getUser(tok.access_token);
    const input = {
      channelId: `tt_${tok.open_id}`,
      displayName: info.display_name ?? "TikTok",
      followerCount: info.follower_count ?? null,
      teamId,
      openId: tok.open_id,
      access: tok.access_token,
      refresh: tok.refresh_token,
      expiresIn: tok.expires_in,
      refreshExpiresIn: tok.refresh_expires_in,
      scope: tok.scope,
    };
    if (!nestTiktokEnabled() && process.env.USE_NEST_ALL === "1") {
      return fail("USE_NEST_ALL: không fallback TikTok");
    }
    const saved = nestTiktokEnabled()
      ? await nestPost<{ ok: true; name: string } | { ok: false; error: string }>("/tiktok/save", input)
      : await saveTiktokChannel(user, input);
    if (!saved.ok) return fail(saved.error);
    return done(`tiktok_ok=${encodeURIComponent(saved.name)}`);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Không kết nối được TikTok");
  }
}
