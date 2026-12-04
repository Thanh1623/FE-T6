"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { formStr } from "@/lib/form-str";

const COOKIE_OPTS = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };

type LoginResponse = { status?: unknown; access_token?: unknown; refresh_token?: unknown };

export async function login(form: FormData) {
  const email = formStr(form, "email").trim().toLowerCase();
  const password = formStr(form, "password");
  const captchaToken = formStr(form, "cf-turnstile-response") || undefined;
  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !captchaToken) redirect("/login?error=captcha");

  const { nestApiUrl } = await import("@/lib/nest");
  const base = nestApiUrl();
  if (!base) redirect("/login?error=busy");

  let body: LoginResponse | null = null;
  try {
    const res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password, captchaToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) throw new Error(`login ${res.status}`);
    body = (await res.json()) as LoginResponse;
  } catch (e) {
    console.error("[login]", e);
  }
  if (!body) redirect("/login?error=busy");

  if (body.status === "captcha") redirect("/login?error=captcha");
  if (body.status === "pending") redirect("/login?error=pending");
  if (body.status === "locked") redirect("/login?error=locked");
  if (body.status !== "ok" || typeof body.access_token !== "string" || typeof body.refresh_token !== "string") {
    redirect("/login?error=1");
  }

  const store = await cookies();
  store.set("nt_at", body.access_token, COOKIE_OPTS);
  store.set("nt_rt", body.refresh_token, COOKIE_OPTS);
  redirect("/");
}

export async function logout() {
  const store = await cookies();
  store.delete("nt_at");
  store.delete("nt_rt");
  redirect("/login");
}
