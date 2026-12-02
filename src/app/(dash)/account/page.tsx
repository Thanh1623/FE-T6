import ChangePassword from "@/components/users/ChangePassword";
import { ProfileForm, SignOutAll } from "@/components/users/ProfileForm";
import { requireUser } from "@/lib/session";
import { localAccountPage } from "@/lib/account-page";
import { nestAccountEnabled, nestGet } from "@/lib/nest";

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="mt-0.5 text-sm text-ink-2">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default async function AccountPage() {
  const user = await requireUser();
  const data = nestAccountEnabled()
    ? await nestGet<Awaited<ReturnType<typeof localAccountPage>>>("/account")
    : await localAccountPage(user);
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="font-semibold">Tài khoản</h1>
      <Card title="Hồ sơ">
        <ProfileForm fullName={data.fullName} rows={data.rows} />
        <p className="mt-3 text-xs text-ink-muted">Vai trò, team và email do Quản lý thay đổi.</p>
      </Card>
      <Card title="Đổi mật khẩu"><ChangePassword /></Card>
      <Card title="Phiên đăng nhập"><SignOutAll /></Card>
    </div>
  );
}
