import RndTabs from "@/components/grid/RndTabs";
import RndShell from "@/components/grid/RndShell";
import { requireUser } from "@/lib/session";
import { localRndTabsPage } from "@/lib/rnd-tabs-page";
import { nestGet, nestRndTabsEnabled } from "@/lib/nest";

// Mọi trang R&D dùng chung thanh bảng; số bên cạnh = số mẫu đã đi qua bước đó (gồm cả mẫu đã sang bước sau)
export default async function RndLayout({ children }: LayoutProps<"/rnd">) {
  const user = await requireUser();
  const { counts } = nestRndTabsEnabled()
    ? await nestGet<Awaited<ReturnType<typeof localRndTabsPage>>>("/rnd/tabs")
    : await localRndTabsPage(user);
  return (
    // RndShell: trang bảng bỏ lề dưới chung (bảng kéo sát đáy màn hình); trang khác giữ lề
    <RndShell>
      <RndTabs counts={counts} role={user.role} />
      {children}
    </RndShell>
  );
}
