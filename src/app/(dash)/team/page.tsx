import Link from "next/link";
import { requireUser } from "@/lib/session";
import { fmtInt } from "@/lib/data";
import { ROLE_LABELS } from "@/lib/roles";
import { tiktokConfigured } from "@/lib/tiktok/api";
import PageLists from "./PageLists";
import ConnectForm from "./ConnectForm";
import SourcePicker from "./SourcePicker";
import MetaAdmin from "./MetaAdmin";
import TagManager from "./TagManager";
import TeamAdmin from "@/components/users/TeamAdmin";
import { localTeamPage, TEAM_FREE, type TeamTab } from "@/lib/team-page";
import {
  asQuery, comparePage, nestGet, nestQueryPath, nestTeamEnabled, stableJson,
} from "@/lib/nest";

type Tab = TeamTab;
const FREE = TEAM_FREE;
const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(-2).join("").toUpperCase();
const statNum = (v: number | null) => (v === null ? "—" : fmtInt(v));

function Tile({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: string; tone?: "warn" | "accent" | "good" }) {
  const color = tone === "warn" ? "text-warn-ink" : tone === "accent" ? "text-accent" : tone === "good" ? "text-good" : "";
  return (
    <div className="min-w-0 rounded-xl border border-line bg-surface px-4 py-3">
      <div className="text-xs font-medium text-ink-2">{label}</div>
      <div className={`mt-0.5 text-2xl font-semibold tabular-nums ${color}`}>{value}</div>
      {hint && <div className="mt-0.5 truncate text-2xs text-ink-muted" title={hint}>{hint}</div>}
    </div>
  );
}

// Trang Team: Quản lý thấy mọi team (danh sách bên trái + chi tiết từng team); trưởng team / thành viên chỉ thấy team của mình.
// Nghiệp vụ: mỗi team sở hữu một tập Page + tag Sapo; số traffic và số bán của team = số của các Page / tag đó. Mỗi Page / tag chỉ thuộc 1 team.
//   Quản lý: gán / gỡ Page và tag cho bất kỳ team · đánh dấu Page R&D · xem mọi team
//   Trưởng team: chọn Page CHƯA có team, bỏ Page của team mình, thêm / gỡ tag, kết nối Page cho team mình
//   Thành viên (R&D…): chỉ xem
export default async function TeamPage({ searchParams }: PageProps<"/team">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : null);
  const ttOk = one("tiktok_ok"), ttErr = one("tiktok_error");
  const user = await requireUser(["admin", "rnd"]);
  const qsp = asQuery(sp as Record<string, unknown>);
  const path = nestQueryPath("/team", qsp);
  const data = nestTeamEnabled()
    ? await nestGet<Awaited<ReturnType<typeof localTeamPage>>>(path)
    : await localTeamPage(user, qsp);
  const parity = qsp.check !== "2" ? null : nestTeamEnabled()
    ? { ok: stableJson(await localTeamPage(user, qsp)) === stableJson(data), via: "nest-flag" as const }
    : await comparePage(path, data, "local");
  const {
    isAdmin, canPick, isFree, tab, sel, team, teams, channels, tags, teamMembers, teamCh, teamTags,
    rail, freeCount, stats, adminTeams, adminUsers,
  } = data;
  const href = (t?: string | null, tb?: Tab) => { const p = new URLSearchParams(); if (t) p.set("t", t); if (tb && tb !== "pages") p.set("tab", tb); const s = p.toString(); return `/team${s ? `?${s}` : ""}`; };
  const leads = teamMembers.filter((m) => m.is_team_lead);
  const byPlat = (p: string) => teamCh.filter((c) => c.platform === p).length;

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "pages", label: "Kênh & Page", count: teamCh.length },
    { id: "members", label: "Thành viên", count: teamMembers.length },
    { id: "tags", label: "Tag Sapo", count: teamTags.length },
    ...(canPick ? [{ id: "connect" as const, label: "Kết nối nguồn" }] : []),
  ];

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold">{isAdmin ? "Quản lý team" : "Team của tôi"}</h1>
          <p className="text-sm text-ink-2">
            {isAdmin ? "Gán Page và tag cho từng team, xem thành viên và kết quả traffic · số bán của mỗi team."
              : team ? "Page và tag mà team theo dõi traffic và số bán." : "Bạn chưa thuộc team nào — nhờ Quản lý gán team."}
          </p>
        </div>
        <p className="max-w-sm text-right text-2xs text-ink-muted">Mỗi Page / tag chỉ thuộc 1 team nên số liệu các team không cộng trùng. Team chỉ thấy số liệu của mình.</p>
      </header>

      {parity && (
        <pre className={`overflow-auto rounded-lg p-3 text-xs ${parity.ok ? "bg-grid" : "bg-bad/10 text-bad"}`}>
          {JSON.stringify(parity, null, 2)}
        </pre>
      )}

      {ttOk && <p className="rounded-lg bg-grid px-3 py-2 text-sm text-good">✓ Đã kết nối TikTok “{ttOk}”. Số liệu về sau lần đồng bộ kế tiếp.</p>}
      {ttErr && <p className="rounded-lg bg-warn-bg px-3 py-2 text-sm text-warn-ink">⛔ TikTok: {ttErr}</p>}

      <div className={isAdmin ? "grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]" : ""}>
        {/* Danh sách team (Quản lý) */}
        {isAdmin && (
          <nav aria-label="Danh sách team" className="space-y-1.5 lg:sticky lg:top-3 lg:self-start">
            <div className="px-1 text-2xs font-bold uppercase tracking-wide text-ink-muted">Team · {teams.length}</div>
            {rail.map((t) => {
              const on = t.id === sel;
              return (
                <Link key={t.id} href={href(t.id, tab)} aria-current={on ? "page" : undefined}
                  className={`block rounded-xl border px-3 py-2.5 transition ${on ? "border-accent bg-accent/5 shadow-sm" : "border-line bg-surface hover:border-accent/60"}`}>
                  <div className="flex items-center gap-2">
                    <span className={`flex h-7 w-7 flex-none items-center justify-center rounded-lg text-2xs font-bold ${on ? "bg-accent text-white" : "bg-grid text-ink-2"}`}>{initials(t.name)}</span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm ${on ? "font-semibold text-accent" : "font-medium"}`}>{t.name}</span>
                      <span className="block truncate text-2xs text-ink-muted">{t.lead ? `Trưởng team: ${t.lead}` : "Chưa có trưởng team"}</span>
                    </span>
                  </div>
                  <div className="mt-1.5 flex gap-3 pl-9 text-2xs text-ink-2 tabular-nums">
                    <span title="Thành viên">👤 {t.members}</span><span title="Page theo dõi">📄 {t.pages}</span><span title="Tag Sapo">🏷 {t.tags}</span>
                    {t.pages + t.tags === 0 && <span className="text-warn-ink">chưa có kênh</span>}
                  </div>
                </Link>
              );
            })}
            <Link href={href(FREE)} aria-current={isFree ? "page" : undefined}
              className={`flex items-center justify-between rounded-xl border border-dashed px-3 py-2.5 text-sm transition ${isFree ? "border-accent bg-accent/5 font-semibold text-accent" : "border-line text-ink-2 hover:border-accent/60"}`}>
              <span>Page chưa có team</span>
              <span className={`rounded-md px-2 py-0.5 text-2xs font-semibold tabular-nums ${freeCount ? "bg-warn-bg text-warn-ink" : "bg-grid text-ink-muted"}`}>{freeCount}</span>
            </Link>
          </nav>
        )}

        <div className="min-w-0 space-y-4">
          {/* ===== Page chưa có team (Quản lý) ===== */}
          {isFree && (
            <section className="space-y-3">
              <div>
                <h2 className="text-base font-semibold">Page chưa có team</h2>
                <p className="text-xs text-ink-muted">Page vừa kết nối hoặc đã gỡ khỏi team. Chọn team rồi bấm “Gán” — từ đó traffic và số bán của Page tính cho team đó.</p>
              </div>
              <PageLists channels={channels} teams={teams} scopeTeamId={null} isAdmin canPick onlyFree />
            </section>
          )}

          {/* ===== Không có team để hiển thị ===== */}
          {!isFree && !team && (
            <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-10 text-center text-sm text-ink-muted">
              {isAdmin ? "Chưa có team nào — thêm team ở mục “Thêm / đổi tên / ngừng team” bên dưới." : "Bạn chưa thuộc team nào — nhờ Quản lý gán team."}
            </p>
          )}

          {/* ===== Chi tiết team ===== */}
          {team && (
            <>
              <section className="rounded-xl border border-line bg-surface p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-accent text-sm font-bold text-white">{initials(team.name)}</span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-semibold">Team {team.name}</h2>
                    <p className="truncate text-xs text-ink-2">
                      {leads.length ? <>Trưởng team: <b className="text-ink-1">{leads.map((l) => l.full_name).join(", ")}</b></> : <span className="text-warn-ink">Chưa có trưởng team — chỉ Quản lý chọn được Page cho team này</span>}
                      {" · "}{teamMembers.length} thành viên
                    </p>
                  </div>
                  {isAdmin && <Link href="/users" className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-2 hover:bg-grid">Quản lý người dùng →</Link>}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <Tile label="Page theo dõi" value={teamCh.length} tone={teamCh.length ? undefined : "warn"}
                    hint={teamCh.length ? `FB ${byPlat("facebook")} · IG ${byPlat("instagram")} · TikTok ${byPlat("tiktok")}` : "Chưa chọn Page nào"} />
                  <Tile label="Tag Sapo" value={teamTags.length} hint="Số bán theo tag đơn hàng" />
                  <Tile label="Lượt xem 30 ngày" value={statNum(stats.views)} tone="accent" hint="Tổng các Page của team · Page chưa kết nối: lượt xem các video có gắn mã SP" />
                  <Tile label="SL bán 30 ngày" value={statNum(stats.sold)} tone="good" hint="Thuần (trừ hoàn) · Page + tag" />
                </div>
              </section>

              <div role="tablist" aria-label="Nội dung team" className="flex gap-1 overflow-x-auto border-b border-line">
                {tabs.map((t) => (
                  <Link key={t.id} href={href(isAdmin ? team.id : null, t.id)} role="tab" aria-selected={tab === t.id} scroll={false}
                    className={`flex items-center gap-1.5 whitespace-nowrap rounded-t-md border-b-[3px] px-3 py-2 text-sm transition ${tab === t.id ? "border-accent bg-accent/10 font-bold text-accent" : "border-transparent text-ink-2 hover:bg-grid hover:text-ink-1"}`}>
                    {t.label}{t.count !== undefined && <span className={`rounded-md px-1.5 text-2xs font-semibold tabular-nums ${tab === t.id ? "bg-accent text-white" : "bg-grid text-ink-2"}`}>{t.count}</span>}
                  </Link>
                ))}
              </div>

              {tab === "pages" && (
                <PageLists channels={channels} teams={teams} scopeTeamId={team.id} isAdmin={isAdmin} canPick={canPick} />
              )}

              {tab === "members" && (
                <section className="overflow-hidden rounded-xl border border-line bg-surface">
                  {teamMembers.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-ink-muted">Team chưa có thành viên{isAdmin ? " — gán ở trang Người dùng." : "."}</p>
                  ) : (
                    <ul className="divide-y divide-line">
                      {[...teamMembers].sort((a, b) => Number(b.is_team_lead) - Number(a.is_team_lead) || a.full_name.localeCompare(b.full_name, "vi")).map((m) => (
                        <li key={m.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                          <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-2xs font-bold ${m.is_team_lead ? "bg-accent text-white" : "bg-grid text-ink-2"}`}>{initials(m.full_name)}</span>
                          <span className="min-w-0 flex-1 truncate font-medium">{m.full_name}</span>
                          <span className="text-xs text-ink-2">{ROLE_LABELS[m.role as keyof typeof ROLE_LABELS] ?? m.role}</span>
                          <span className={`w-24 rounded-md px-2 py-0.5 text-center text-2xs font-medium ${m.is_team_lead ? "bg-accent/10 text-accent" : "bg-grid text-ink-muted"}`}>{m.is_team_lead ? "Trưởng team" : "Thành viên"}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="border-t border-line bg-page px-4 py-2 text-2xs text-ink-muted">Trưởng team chọn Page, tag và kết nối nguồn cho team; thành viên chỉ xem số liệu.</p>
                </section>
              )}

              {tab === "tags" && (
                <TagManager tags={tags} canPick={canPick} teamId={team.id} />
              )}

              {tab === "connect" && canPick && (
                <div className="space-y-3">
                  <section className="space-y-2">
                    <div>
                      <h2 className="text-base font-semibold">Chọn Page, Instagram, TikTok của team</h2>
                      <p className="text-xs text-ink-muted">Nguồn có sẵn trong hệ thống: bấm “Liên kết” để tính traffic của nguồn đó cho team {team.name}. Chưa thấy nguồn cần tìm thì kết nối mới ở bên dưới.</p>
                    </div>
                    <SourcePicker channels={channels.filter((c) => !c.team_id || c.team_id === team.id)} teamId={team.id} canPick={canPick} />
                  </section>
                  <ConnectForm teams={null} fixedTeamName={team.name} teamId={isAdmin ? team.id : undefined} />
                  <section className="space-y-2 rounded-xl border border-line bg-surface p-4 text-sm">
                    <h2 className="font-medium">🎵 Kết nối TikTok của team</h2>
                    <p className="text-xs text-ink-muted">
                      Chủ tài khoản TikTok (cá nhân hoặc Business) bấm nút, đăng nhập TikTok và đồng ý cấp quyền đọc video + số liệu cơ bản. Mỗi tài khoản kết nối một lần,
                      hệ thống tự gia hạn. TikTok chỉ trả số liệu cộng dồn của từng video nên số liệu theo ngày tính từ lúc kết nối.
                    </p>
                    {tiktokConfigured() ? (
                      <form method="get" action="/api/tiktok/connect" className="flex flex-wrap items-center gap-2">
                        {isAdmin && <input type="hidden" name="team" value={team.id} />}
                        <button className="rounded-lg bg-accent px-4 py-2 font-medium text-white hover:opacity-90">Kết nối TikTok cho team {team.name}</button>
                      </form>
                    ) : (
                      <p className="text-xs text-warn-ink">Chưa cấu hình TikTok: cần đặt TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, TIKTOK_REDIRECT_URI trên Vercel.</p>
                    )}
                  </section>
                  {isAdmin && <MetaAdmin />}
                </div>
              )}
            </>
          )}

          {/* ===== Quản lý danh sách team (chỉ Quản lý): thêm, đổi tên, ngừng / kích hoạt ===== */}
          {isAdmin && (
            <details className="group rounded-xl border border-line bg-surface">
              <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold">Thêm / đổi tên / ngừng team <span className="font-normal text-ink-muted">· {adminTeams.length} team</span></summary>
              <div className="border-t border-line p-3"><TeamAdmin teams={adminTeams} users={adminUsers} /></div>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
