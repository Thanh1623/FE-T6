import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { nestApiUrl, nestRndSourceEnabled } from "@/lib/nest";
import { takeRndSource } from "@/lib/rnd-source";
import { supabaseAuth } from "@/lib/supabase/server";

// GET /api/rnd/source?product=<id> — team bấm "Lấy source": ghi nhận ai (team nào) lấy rồi chuyển tới kho source của sản phẩm.
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/login", req.url));
  if (user.role !== "admin" && user.role !== "rnd" && user.role !== "media") {
    return NextResponse.json({ error: "Không có quyền" }, { status: 403 });
  }

  const id = new URL(req.url).searchParams.get("product") ?? "";
  try {
    if (!nestRndSourceEnabled() && process.env.USE_NEST_ALL === "1") {
      throw new Error("USE_NEST_ALL: không fallback rnd/source");
    }
    const { url } = nestRndSourceEnabled()
      ? await nestSource(id)
      : await takeRndSource(user, id);
    return NextResponse.redirect(url);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Lỗi";
    const status = /không hợp lệ/i.test(msg) ? 400 : /chưa có link/i.test(msg) ? 404 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}

async function nestSource(productId: string): Promise<{ url: string }> {
  const base = nestApiUrl();
  if (!base) throw new Error("Thiếu NEST_API_URL");
  const { data } = await (await supabaseAuth()).auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Chưa đăng nhập");
  const res = await fetch(`${base}/api/rnd/source?product=${encodeURIComponent(productId)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({})) as { url?: string; message?: string; error?: string };
  if (!res.ok) throw new Error(body.message ?? body.error ?? `Nest ${res.status}`);
  if (!body.url) throw new Error("Sản phẩm này chưa có link source");
  return { url: body.url };
}
