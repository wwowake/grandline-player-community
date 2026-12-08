
"use client";

import { useEffect, useState } from "react";

function taiwanParts(value) {
  if (!value) return { date: "", time: "" };

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));

  const get = (type) =>
    parts.find((part) => part.type === type)?.value || "";

  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}

function formatTaiwanTime(value) {
  if (!value) return "尚未設定";

  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}

export default function ServiceControl() {
  const [service, setService] = useState(null);
  const [reason, setReason] = useState("系統維護中，暫停接受新訂單。");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadStatus() {
    try {
      const response = await fetch("/api/service", {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "讀取服務狀態失敗");
      }

      setService(data);
      setReason(data.reason || "系統維護中，暫停接受新訂單。");

      const parts = taiwanParts(data.reopenAt);
      setDate(parts.date);
      setTime(parts.time);
    } catch (err) {
      setError(err.message || "讀取服務狀態失敗");
    }
  }

  useEffect(() => {
    loadStatus();
  }, []);

  async function saveService(isPaused) {
    if (busy) return;

    setError("");
    setMessage("");

    if (isPaused && ((date && !time) || (!date && time))) {
      setError("預約恢復日期和時間請一起填寫。");
      return;
    }

    let reopenAt = null;

    if (isPaused && date && time) {
      const parsed = new Date(`${date}T${time}:00+08:00`);

      if (
        Number.isNaN(parsed.getTime()) ||
        parsed.getTime() <= Date.now()
      ) {
        setError("預約恢復時間必須晚於現在的台灣時間。");
        return;
      }

      reopenAt = parsed.toISOString();
    }

    const prompt = isPaused
      ? reopenAt
        ? `確定停止接單，並於台灣時間 ${date} ${time} 自動恢復嗎？`
        : "確定停止接單，並持續暫停直到管理員手動恢復嗎？"
      : "確定立即恢復接單嗎？";

    if (!window.confirm(prompt)) return;

    setBusy(true);

    try {
      const response = await fetch("/api/service", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPaused, reopenAt, reason }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "更新失敗");
      }

      setService(data);
      setMessage(
        isPaused
          ? "服務已停止，新訂單將暫時無法送出。"
          : "服務已恢復，可以正常接收新訂單。"
      );

      const parts = taiwanParts(data.reopenAt);
      setDate(parts.date);
      setTime(parts.time);
    } catch (err) {
      setError(err.message || "更新服務狀態失敗");
    } finally {
      setBusy(false);
    }
  }

  const panel = {
    background: "rgba(8, 7, 25, 0.88)",
    border: "1px solid rgba(180, 130, 255, 0.65)",
    borderRadius: "16px",
    padding: "18px",
    margin: "22px 0",
    boxShadow: "0 0 22px rgba(125, 65, 255, 0.16)",
  };

  const input = {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px",
    marginTop: "7px",
    borderRadius: "9px",
    border: "1px solid #8064ad",
    background: "#17132b",
    color: "white",
    fontSize: "16px",
  };

  const label = {
    display: "block",
    marginTop: "14px",
    color: "#e4d5ff",
    fontWeight: "bold",
  };

  return (
    <section style={panel}>
      <h2 style={{ marginTop: 0, color: "#d9b8ff" }}>
        全站服務控制
      </h2>

      <div
        style={{
          padding: "13px",
          borderRadius: "10px",
          background: service?.isPaused
            ? "rgba(110, 15, 35, .35)"
            : "rgba(10, 105, 62, .28)",
          border: `1px solid ${service?.isPaused ? "#ff5368" : "#36e69a"}`,
          color: service?.isPaused ? "#ff8c9b" : "#69f0ae",
          fontWeight: "bold",
        }}
      >
        {service
          ? service.isPaused
            ? "● 停止服務中"
            : "● 正常營運中"
          : "正在讀取服務狀態…"}
      </div>

      {service?.isPaused && (
        <p style={{ color: "#ffd5dc" }}>
          預計恢復：{formatTaiwanTime(service.reopenAt)}
          {service.reopenAt
            ? "（台灣時間）"
            : "（未設定，需手動恢復）"}
        </p>
      )}

      <label style={label}>暫停公告原因</label>
      <input
        style={input}
        value={reason}
        maxLength={200}
        onChange={(e) => setReason(e.target.value)}
        placeholder="例如：系統維護中"
      />

      <label style={label}>預約恢復日期（台灣時間）</label>
      <input
        style={input}
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />

      <label style={label}>預約恢復時間（台灣時間）</label>
      <input
        style={input}
        type="time"
        value={time}
        onChange={(e) => setTime(e.target.value)}
      />

      <p style={{ color: "#c7b8df", fontSize: "13px", lineHeight: 1.6 }}>
        日期和時間都留空：停止服務直到你手動恢復。
        填寫兩者：到時間自動恢復。
      </p>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          marginTop: "18px",
        }}
      >
        <button
          type="button"
          onClick={() => saveService(true)}
          disabled={busy || service?.isPaused || !service}
          style={{
            flex: "1 1 150px",
            padding: "18px 12px",
            border: "3px solid #ff5368",
            borderRadius: "14px",
            background: "linear-gradient(145deg,#a91532,#4d0718)",
            color: "white",
            fontWeight: "bold",
            fontSize: "17px",
            boxShadow: "0 0 18px rgba(255,50,90,.35)",
          }}
        >
          {busy ? "處理中…" : "⛔ 停止服務"}
        </button>

        <button
          type="button"
          onClick={() => saveService(false)}
          disabled={busy || !service?.isPaused}
          style={{
            flex: "1 1 150px",
            padding: "18px 12px",
            border: "3px solid #36e69a",
            borderRadius: "14px",
            background: "linear-gradient(145deg,#087a4a,#06442e)",
            color: "white",
            fontWeight: "bold",
            fontSize: "17px",
          }}
        >
          {busy ? "處理中…" : "▶ 恢復服務"}
        </button>
      </div>

      <button
        type="button"
        onClick={loadStatus}
        disabled={busy}
        style={{ ...input, cursor: "pointer" }}
      >
        重新讀取服務狀態
      </button>

      {message && <p style={{ color: "#72f0ad" }}>{message}</p>}
      {error && <p style={{ color: "#ff8c9b" }}>{error}</p>}
    </section>
  );
}
