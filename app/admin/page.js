
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import OrdersList from "./orders-list";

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
      <main
        style={{
          padding: "40px",
          textAlign: "center",
          color: "white",
          minHeight: "100vh",
          background: "#09091b",
        }}
      >
        <h1>沒有管理員權限</h1>
        <p>這個 Google 帳號尚未獲得管理員授權。</p>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "30px 16px",
        color: "#f5f0ff",
        backgroundColor: "#09091b",
        backgroundImage:
          "linear-gradient(rgba(5, 5, 20, 0.38), rgba(5, 5, 20, 0.68)), url('/75761CA3-0D25-4418-A60B-C7451739EC02.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: "fixed",
      }}
    >
      <div
        style={{
          maxWidth: "900px",
          margin: "0 auto",
        }}
      >
        <h1>管理員控制台</h1>
        <p>GRAND LINE PLAYER COMMUNITY</p>
        <p>管理員登入成功。</p>

        <h2>訂單管理</h2>
        <OrdersList />
      </div>
    </main>
  );
}
