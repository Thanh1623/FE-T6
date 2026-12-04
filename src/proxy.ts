import { NextResponse, type NextRequest } from "next/server";

// Làm mới phiên (JWT Nest tự ký) mỗi request + chặn trang khi chưa đăng nhập.
// Phân quyền theo vai trò kiểm tra ở từng trang/action (requireUser), không ở đây.
// KHÔNG verify chữ ký ở đây (chỉ đọc exp để quyết định có cần refresh) — verify thật nằm ở NestAuthGuard
// mỗi lần gọi API; secret ký JWT chỉ nằm ở Nest, không cần lộ ra FE.
const COOKIE_OPTS = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };

function decodeExp(jwt: string | undefined): number | null {
  if (!jwt) return null;
  const parts = jwt.split(".");
  if (parts.length !== 3) return null;
  try {
    const json = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as { exp?: unknown };
    return typeof json.exp === "number" ? json.exp : null;
  } catch {
    return null;
  }
}

async function refresh(refreshToken: string): Promise<{ access_token: string; refresh_token: string } | null> {
  const base = process.env.NEST_API_URL?.replace(/\/$/, "");
  if (!base) return null;
  try {
    const res = await fetch(`${base}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access_token?: unknown; refresh_token?: unknown };
    return typeof data.access_token === "string" && typeof data.refresh_token === "string"
      ? { access_token: data.access_token, refresh_token: data.refresh_token }
      : null;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const isAuthPage = ["/login", "/register"].some((p) => request.nextUrl.pathname.startsWith(p));
  const at = request.cookies.get("nt_at")?.value;
  const rt = request.cookies.get("nt_rt")?.value;
  const exp = decodeExp(at);
  const now = Math.floor(Date.now() / 1000);

  // Còn hạn (biên 60 giây) → đi tiếp, không cần làm mới
  if (exp && exp - now >= 60) return NextResponse.next({ request });

  if (rt) {
    const next = await refresh(rt);
    if (next) {
      const response = NextResponse.next({ request });
      response.cookies.set("nt_at", next.access_token, COOKIE_OPTS);
      response.cookies.set("nt_rt", next.refresh_token, COOKIE_OPTS);
      return response;
    }
    // Làm mới thất bại (hết hạn / family đã bị revoke) → coi như chưa đăng nhập
  }

  if (isAuthPage) return NextResponse.next({ request });
  const response = NextResponse.redirect(new URL("/login", request.url));
  response.cookies.delete("nt_at");
  response.cookies.delete("nt_rt");
  return response;
}

export const config = {
  // privacy / terms: trang công khai (TikTok / Meta yêu cầu địa chỉ Điều khoản + Chính sách bảo mật mở được khi chưa đăng nhập)
  matcher: ["/((?!api/cron|api/internal|api/setup|privacy|terms|tiktok.*\.txt|_next/static|_next/image|favicon.ico).*)"],
};
