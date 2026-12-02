import UserAdmin from "@/components/users/UserAdmin";
import { requireUser } from "@/lib/session";
import { localUsersPage } from "@/lib/users-page";
import { nestGet, nestUsersEnabled } from "@/lib/nest";

export default async function UsersPage() {
  const me = await requireUser(["admin"]);
  const data = nestUsersEnabled()
    ? await nestGet<Awaited<ReturnType<typeof localUsersPage>>>("/users")
    : await localUsersPage(me);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-semibold">Người dùng</h1>
        <p className="text-sm text-ink-2">
          Quản lý: mọi quyền + cài KPI · R&amp;D: sưu tầm mẫu, đặt xưởng, giao việc, duyệt 3D/source ·
          Thiết kế 3D / Media: làm việc được giao · Đẩy mẫu ĐVKD: team nhận việc xem mẫu, mở Source · Trưởng team: duyệt mẫu + duyệt Win của team
        </p>
      </div>
      <UserAdmin meId={data.meId} teams={data.teams} users={data.users} />
    </div>
  );
}
