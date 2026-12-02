import { NextResponse } from "next/server";
import { isAuthorized } from "@/lib/sync/auth";
import { setupChannels } from "@/lib/sync";
import { metaTokens } from "@/lib/meta/token";
import { nestSetupEnabled } from "@/lib/nest";

// POST /api/setup: đọc FB_USER_TOKEN / FB_SYSTEM_TOKEN, lưu các Trang + Page Token vào DB.
// Chạy lại khi thêm Trang mới, liên kết Instagram, hoặc token bị thu hồi.
export async function POST(req: Request) {
  if (!isAuthorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (nestSetupEnabled()) {
    const base = process.env.NEST_API_URL?.replace(/\/$/, "");
    if (!base) return NextResponse.json({ error: "Thiếu NEST_API_URL" }, { status: 500 });
    const res = await fetch(`${base}/api/setup`, {
      method: "POST",
      headers: { authorization: req.headers.get("authorization") ?? "" },
    });
    const body = await res.json().catch(() => ({}));
    return NextResponse.json(body, { status: res.status });
  }
  if (process.env.USE_NEST_ALL === "1") {
    return NextResponse.json({ error: "USE_NEST_ALL: không fallback setup" }, { status: 500 });
  }

  const tokens = metaTokens();
  if (!tokens.length) return NextResponse.json({ error: "Thiếu FB_USER_TOKEN / FB_SYSTEM_TOKEN" }, { status: 500 });

  try {
    const accounts = [];
    for (const t of tokens) accounts.push(...(await setupChannels(t.token, t.source)));
    return NextResponse.json({ accounts });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
