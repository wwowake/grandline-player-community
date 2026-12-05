
"use client";

import { useState } from "react";
import { createClient } from "../../../lib/supabase/client";

export default function AdminLoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleGoogleLogin() {
    setLoading(true);
    setError("");

    const supabase = createClient();

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
  }

  return (
    <main style={{
      minHeight: "100vh",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      background: "#f3f4f6",
      padding: "20px"
    }}>
      <div style={{
        background: "white",
        padding: "32px",
        borderRadius: "16px",
        width: "100%",
        maxWidth: "380px",
        textAlign: "center"
      }}>
        <h1>管理員登入</h1>
        <p>GRAND LINE PLAYER COMMUNITY</p>

        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          style={{
            width: "100%",
            padding: "14px",
            borderRadius: "8px",
            border: "1px solid #ddd",
            background: "#fff",
            cursor: "pointer",
            fontSize: "16px"
          }}
        >
          {loading ? "正在前往 Google..." : "使用 Google 登入"}
        </button>

        {error && (
          <p style={{ color: "red" }}>{error}</p>
        )}
      </div>
    </main>
  );
}
