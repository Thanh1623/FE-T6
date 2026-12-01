import { requireUser } from "@/lib/session";
import { OPTION_KEYS, type OptionKey } from "@/lib/rnd-options";
import { localRndSettingsPage } from "@/lib/rnd-settings-page";
import {
  asQuery, comparePage, nestGet, nestQueryPath, nestRndSettingsEnabled, stableJson,
} from "@/lib/nest";
import OptionEditor from "./OptionEditor";

// Cấu hình danh sách lựa chọn của các ô chọn trong bộ bảng R&D
export default async function RndConfigPage({ searchParams }: PageProps<"/rnd/settings">) {
  const user = await requireUser(["admin", "rnd"]);
  const sp = await searchParams;
  const qsp = asQuery(sp as Record<string, unknown>);
  const path = nestQueryPath("/rnd/settings", qsp);
  const data = nestRndSettingsEnabled()
    ? await nestGet<Awaited<ReturnType<typeof localRndSettingsPage>>>(path)
    : await localRndSettingsPage(user, qsp);
  const parity = qsp.check !== "2" ? null : nestRndSettingsEnabled()
    ? { ok: stableJson(await localRndSettingsPage(user, qsp)) === stableJson(data), via: "nest-flag" as const }
    : await comparePage(path, data, "local");
  const { options, canEdit } = data;
  return (
    <div className="space-y-4">
      {parity && (
        <pre className={`overflow-auto rounded-lg p-3 text-xs ${parity.ok ? "bg-grid" : "bg-bad/10 text-bad"}`}>
          {JSON.stringify(parity, null, 2)}
        </pre>
      )}
      <div>
        <h1 className="font-semibold">Cấu hình</h1>
        <p className="text-sm text-ink-2">
          Danh sách lựa chọn của các ô chọn. Đổi tên 1 lựa chọn thì dữ liệu cũ cũng đổi theo (trừ ô chọn nhiều: Dòng SP, Loại đá, Màu sắc).
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(Object.keys(OPTION_KEYS) as OptionKey[]).map((k) => (
            <OptionEditor key={k} optionKey={k} label={OPTION_KEYS[k]} initial={options[k]} canEdit={canEdit} />
        ))}
      </div>
    </div>
  );
}
