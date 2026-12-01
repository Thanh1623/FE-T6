import RndWorkspace from "@/components/grid/RndWorkspace";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { localRndWorkspacePage } from "@/lib/rnd-workspace-page";
import { wsKeysFor, type WsData, type WsKey } from "@/lib/rnd-workspace-types";
import {
  nestGet, nestQueryPath, nestRndWorkspaceEnabled,
} from "@/lib/nest";

// Trang 1 bảng R&D: máy chủ chỉ dựng bảng đang mở (hiện nhanh); các bảng còn lại trình duyệt tải ngầm,
// sau đó chuyển bảng không cần gọi máy chủ (xem components/grid/RndWorkspace).
export default async function WorkspacePage({ table }: { table: WsKey }) {
  const user = await requireUser();
  if (!wsKeysFor(user.role).includes(table)) redirect("/rnd/media");   // Media chỉ xem các bảng P3–P6
  const path = nestQueryPath("/rnd/workspace", { keys: table });
  const initial = nestRndWorkspaceEnabled()
    ? await nestGet<WsData>(path)
    : await localRndWorkspacePage(user, { keys: table });
  return <RndWorkspace initial={initial} />;
}
