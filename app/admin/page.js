
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import OrdersList from "./orders-list";
import ServiceControl from "./service-control";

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
        position: "relative",
        isolation: "isolate",
        minHeight: "100vh",
        padding: "30px 16px",
        color: "#f5f0ff",
        backgroundColor: "#09091b",
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          backgroundImage:
            "linear-gradient(rgba(5, 5, 20, 0.30), rgba(5, 5, 20, 0.55)), url('/75761CA3-0D25-4418-A60B-C7451739EC02.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          maxWidth: "900px",
          margin: "0 auto",
        }}
      >
        <h1>管理員控制台</h1>
        <p>GRAND LINE PLAYER COMMUNITY</p>
        <p>管理員登入成功。</p>

        <ServiceControl />

        <h2>訂單管理</h2>
        <OrdersList />
      </div>
    </main>
  );
}
