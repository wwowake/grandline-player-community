
"use client";

import { useEffect, useState } from "react";

export default function OrdersList() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [workingId, setWorkingId] = useState("");

  async function loadOrders() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/orders", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "讀取訂單失敗");
      }

      setOrders(result.orders || []);
    } catch (err) {
      setError(err.message || "讀取訂單失敗");
    } finally {
      setLoading(false);
    }
  }

  async function updateOrder(orderId, action) {
    const isApprove = action === "approve";

    const confirmed = window.confirm(
      isApprove
        ? "確定要核准這筆訂單嗎？"
        : "確定要將這筆訂單標記為已完成嗎？"
    );

    if (!confirmed) return;

    setWorkingId(orderId);
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        isApprove ? "/api/admin/approve" : "/api/admin/complete",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ orderId }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "操作失敗");
      }

      setMessage(
        isApprove ? "訂單已核准！" : "訂單已完成！名額已釋放。"
      );

      await loadOrders();
    } catch (err) {
      setError(err.message || "操作失敗");
    } finally {
      setWorkingId("");
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  const pending = orders.filter((o) => o.status === "pending").length;
  const active = orders.filter((o) => o.status === "approved").length;
  const completed = orders.filter((o) => o.status === "completed").length;

  return (
    <section>
      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "12px",
        margin: "24px 0"
      }}>
        <div>待審核：{pending}</div>
        <div>進行中：{active}</div>
        <div>已完成：{completed}</div>
        <div>剩餘名額：{Math.max(0, 3 - active)}</div>
      </div>

      <button onClick={loadOrders} disabled={loading}>
        {loading ? "讀取中..." : "重新整理訂單"}
      </button>

      {message && <p style={{ color: "green" }}>{message}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}
      {loading && <p>正在讀取訂單...</p>}

      {!loading && !error && orders.length === 0 && (
        <p>目前沒有訂單。</p>
      )}

      {orders.map((order) => (
        <article
          key={order.id}
          style={{
            border: "1px solid #ddd",
            borderRadius: "12px",
            padding: "16px",
            marginTop: "14px"
          }}
        >
          <h3>訂單：{order.player_id || "未填玩家 ID"}</h3>
          <p>分類：{order.order_category || "未填"}</p>
          <p>項目：{order.order_type || "未填"}</p>
          <p>次數：{order.runs ?? "未填"}</p>
          <p>狀態：{order.status}</p>
          <p>建立時間：{new Date(order.created_at).toLocaleString("zh-TW")}</p>

          {order.status === "pending" && (
            <button
              onClick={() => updateOrder(order.id, "approve")}
              disabled={workingId !== "" || active >= 3}
              style={{
                padding: "10px 16px",
                marginTop: "8px",
                borderRadius: "8px",
                border: "none",
                background: active >= 3 ? "#999" : "#2563eb",
                color: "white"
              }}
            >
              {workingId === order.id
                ? "處理中..."
                : active >= 3
                ? "名額已滿"
                : "核准訂單"}
            </button>
          )}

          {order.status === "approved" && (
            <button
              onClick={() => updateOrder(order.id, "complete")}
              disabled={workingId !== ""}
              style={{
                padding: "10px 16px",
                marginTop: "8px",
                borderRadius: "8px",
                border: "none",
                background: "#16a34a",
                color: "white"
              }}
            >
              {workingId === order.id ? "處理中..." : "完成訂單"}
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
