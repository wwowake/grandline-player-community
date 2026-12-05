
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";

export default async function AdminPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/admin/login");
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const userEmail = user.email?.trim().toLowerCase();

  if (!adminEmail || userEmail !== adminEmail) {
    return (
      <main style={{ padding: "40px", textAlign: "center" }}>
        <h1>沒有管理員權限</h1>
        <p>這個 Google 帳號尚未獲得管理員授權。</p>
      </main>
    );
  }

  return (
    <main style={{ padding: "30px" }}>
      <h1>管理員控制台</h1>
      <p>GRAND LINE PLAYER COMMUNITY</p>
      <p>管理員登入成功。</p>
      <p>訂單管理功能準備中。</p>
    </main>
  );
}
