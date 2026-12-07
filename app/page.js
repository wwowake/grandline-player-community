"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase/index";

const dungeonOptions = {
  一般副本: ["火焰", "冰凍", "地震", "燈光", "暗", "蜘蛛", "岩漿", "佛", "沙子"],
  高級副本: ["鳳凰", "糯米"],
  地牢: ["一般", "困難"],
};

const statusNames = {
  pending: "待審核",
  approved: "進行中",
  completed: "已完成",
  rejected: "已拒絕",
};

function getFee(category, type, runs) {
  const count = Number(runs);

  if (category === "一般副本") {
    if (count <= 2) return { text: "免費", color: "#42e69a" };
    if (count === 3) return { text: "百萬果 × 1", color: "#ffad42" };
    return { text: "紅果 × 1", color: "#ff6262" };
  }

  if (category === "高級副本") {
    if (count === 1) {
      return { text: "玩家自行負擔門票，代打免費", color: "#42e69a" };
    }
    return { text: `紅果 × ${count - 1}`, color: "#ff6262" };
  }

  if (category === "地牢" && type === "一般") {
    return count === 1
      ? { text: "免費", color: "#42e69a" }
      : { text: "紅果 × 1", color: "#ff6262" };
  }

  if (category === "地牢" && type === "困難") {
    return count === 1
      ? { text: "百萬果 × 1", color: "#ffad42" }
      : { text: "紅果 × 1", color: "#ff6262" };
  }

  return { text: "請確認規則", color: "#ffffff" };
}

export default function Home() {
  const [playerId, setPlayerId] = useState("");
  const [category, setCategory] = useState("一般副本");
  const [orderType, setOrderType] = useState("火焰");
  const [runs, setRuns] = useState("1");
  const [acceptedRules, setAcceptedRules] = useState(false);
  const [loading, setLoading] = useState(false);

  const [trackingToken, setTrackingToken] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState("");

  const maxRuns =
    category === "高級副本" ? 4 : category === "地牢" ? 2 : 5;

  const fee = getFee(category, orderType, runs);

  function changeCategory(value) {
    setCategory(value);
    setOrderType(dungeonOptions[value][0]);
    setRuns("1");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!playerId.trim()) {
      alert("請輸入玩家 ID");
      return;
    }

    if (!acceptedRules) {
      alert("請先勾選確認水果規則！");
      return;
    }

    setLoading(true);

    try {
      const newTrackingToken = crypto.randomUUID();

      const { error } = await supabase.from("orders").insert({
        player_id: playerId.trim(),
        order_category: category,
        order_type: orderType,
        runs: Number(runs),
        tracking_token: newTrackingToken,
      });

      if (error) {
        console.error(error);
        alert("送單失敗，請稍後再試。");
        return;
      }

      alert(
        "訂單成功送出！目前狀態：待審核。\n\n你的專屬訂單查詢碼：\n" +
          newTrackingToken +
          "\n\n請保存這組查詢碼，之後查詢進度會用到。"
      );

      setPlayerId("");
      setCategory("一般副本");
      setOrderType("火焰");
      setRuns("1");
      setAcceptedRules(false);
    } finally {
      setLoading(false);
    }
  }

  async function handleLookup(event) {
    event.preventDefault();
    setLookupResult(null);
    setLookupError("");

    if (!trackingToken.trim()) {
      setLookupError("請輸入專屬查詢碼。");
      return;
    }

    setLookupLoading(true);

    try {
      const response = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingToken: trackingToken.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setLookupError(result.error || "查詢失敗，請稍後再試。");
        return;
      }

      setLookupResult(result.order);
    } catch (error) {
      console.error(error);
      setLookupError("目前無法查詢，請稍後再試。");
    } finally {
      setLookupLoading(false);
    }
  }

  const inputStyle = {
    width: "100%",
    padding: "13px",
    border: "1px solid #315b50",
    borderRadius: "10px",
    marginTop: "8px",
    fontSize: "16px",
    background: "#101c1a",
    color: "#ffffff",
    boxSizing: "border-box",
  };

  const labelStyle = {
    display: "block",
    fontWeight: "bold",
    marginTop: "19px",
    color: "#b9f5d7",
  };

  const panelStyle = {
    background: "rgba(7, 19, 17, 0.91)",
    border: "1px solid rgba(92, 255, 176, 0.35)",
    borderRadius: "15px",
    padding: "18px",
    marginTop: "20px",
    boxShadow: "0 0 18px rgba(40, 255, 150, 0.08)",
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "18px 12px 35px",
        backgroundImage:
          "linear-gradient(rgba(2,10,9,0.25), rgba(2,10,9,0.45)), url('/F8CA1BAD-66C0-48C4-9824-55F571C49A84.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
        fontFamily: "Arial, sans-serif",
        color: "#ffffff",
      }}
    >
      <div style={{ maxWidth: "540px", margin: "0 auto" }}>
        <div
          style={{
            textAlign: "center",
            fontSize: "12px",
            color: "#ff7777",
            padding: "8px",
            background: "rgba(30,10,10,0.85)",
            border: "1px solid #a83e3e",
            borderRadius: "8px",
          }}
        >
          網站更新公告｜訂單水果規則已調整，送單前請先閱讀最新規則及確認同意。
        </div>

        <div
          style={{
            background: "rgba(5, 16, 14, 0.94)",
            border: "1px solid rgba(92,255,176,0.45)",
            borderRadius: "20px",
            padding: "22px",
            marginTop: "14px",
            boxShadow: "0 0 30px rgba(0,255,140,0.12)",
          }}
        >
          <header style={{ textAlign: "center" }}>
            <div
              style={{
                fontSize: "12px",
                color: "#70eeb0",
                letterSpacing: "4px",
              }}
            >
              GRAND LINE
            </div>

            <h1
              style={{
                fontSize: "25px",
                color: "#8bffc2",
                margin: "8px 0",
                textShadow: "0 0 12px rgba(70,255,160,0.45)",
              }}
            >
              GRAND LINE PLAYER COMMUNITY
            </h1>

            <p style={{ color: "#b7cfc5", fontSize: "14px" }}>
              玩家副本接單系統
            </p>
          </header>

          <hr style={{ borderColor: "#315b50", margin: "20px 0" }} />

          <h2 style={{ color: "#8bffc2", fontSize: "21px" }}>
            玩家提交訂單
          </h2>

          <form onSubmit={handleSubmit}>
            <label style={labelStyle}>玩家 ID</label>
            <input
              style={inputStyle}
              value={playerId}
              onChange={(e) => setPlayerId(e.target.value)}
              placeholder="請輸入遊戲玩家 ID"
            />

            <label style={labelStyle}>副本分類</label>
            <select
              style={inputStyle}
              value={category}
              onChange={(e) => changeCategory(e.target.value)}
            >
              {Object.keys(dungeonOptions).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <label style={labelStyle}>
              {category === "地牢" ? "地牢難度" : "副本項目"}
            </label>
            <select
              style={inputStyle}
              value={orderType}
              onChange={(e) => setOrderType(e.target.value)}
            >
              {dungeonOptions[category].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <label style={labelStyle}>代打次數</label>
            <select
              style={inputStyle}
              value={runs}
              onChange={(e) => setRuns(e.target.value)}
            >
              {Array.from({ length: maxRuns }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} 次
                </option>
              ))}
            </select>

            <div style={panelStyle}>
              <div style={{ color: "#b9f5d7", fontWeight: "bold" }}>
                本次訂單水果費用
              </div>
              <div
                style={{
                  color: fee.color,
                  fontSize: "21px",
                  fontWeight: "bold",
                  marginTop: "10px",
                }}
              >
                {fee.text}
              </div>
            </div>

            <div
              style={{
                marginTop: "22px",
                padding: "14px",
                border: "1px solid #ff6262",
                borderRadius: "10px",
                background: "rgba(65, 12, 12, 0.5)",
              }}
            >
              <div
                style={{
                  color: "#ff6262",
                  fontWeight: "bold",
                  fontSize: "18px",
                  textAlign: "center",
                }}
              >
                先給水果才會帶
              </div>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginTop: "13px",
                  color: "#ffffff",
                  fontSize: "14px",
                  lineHeight: "1.6",
                }}
              >
                <input
                  type="checkbox"
                  checked={acceptedRules}
                  onChange={(e) => setAcceptedRules(e.target.checked)}
                  style={{ width: "19px", height: "19px" }}
                />
                我已閱讀並同意以上水果規則
              </label>
            </div>

            <button
              type="submit"
              disabled={loading || !acceptedRules}
              style={{
                width: "100%",
                marginTop: "22px",
                padding: "15px",
                border: "none",
                borderRadius: "10px",
                background:
                  loading || !acceptedRules ? "#52645c" : "#19b96c",
                color: "#ffffff",
                fontSize: "17px",
                fontWeight: "bold",
                cursor: loading || !acceptedRules ? "not-allowed" : "pointer",
              }}
            >
              {loading ? "送出中..." : "正式送出訂單"}
            </button>
          </form>

          <p
            style={{
              color: "#a9c2b7",
              fontSize: "12px",
              lineHeight: "1.7",
              marginTop: "13px",
            }}
          >
            訂單送出後將進入待審核，請保存專屬查詢碼。
          </p>

          <hr style={{ borderColor: "#315b50", margin: "24px 0" }} />

          <h2 style={{ color: "#8bffc2", fontSize: "20px" }}>
            訂單進度查詢
          </h2>

          <form onSubmit={handleLookup}>
            <label style={labelStyle}>專屬訂單查詢碼</label>
            <input
              style={inputStyle}
              value={trackingToken}
              onChange={(e) => setTrackingToken(e.target.value)}
              placeholder="請輸入送單後取得的查詢碼"
            />

            <button
              type="submit"
              disabled={lookupLoading}
              style={{
                width: "100%",
                marginTop: "15px",
                padding: "13px",
                border: "1px solid #52e99c",
                borderRadius: "10px",
                background: "#123b2b",
                color: "#aaffd0",
                fontSize: "16px",
                fontWeight: "bold",
              }}
            >
              {lookupLoading ? "查詢中..." : "查詢訂單"}
            </button>
          </form>

          {lookupError && (
            <p style={{ color: "#ff7777", marginTop: "15px" }}>
              {lookupError}
            </p>
          )}

          {lookupResult && (
            <div style={panelStyle}>
              <h3 style={{ color: "#8bffc2", marginTop: 0 }}>
                訂單查詢結果
              </h3>

              <p>玩家 ID：{lookupResult.player_id}</p>
              <p>分類：{lookupResult.order_category}</p>
              <p>項目：{lookupResult.order_type}</p>
              <p>次數：{lookupResult.runs}</p>
              <p>
                狀態：
                {statusNames[lookupResult.status] || lookupResult.status}
              </p>
              <p>
                建立時間：
                {lookupResult.created_at
                  ? new Date(lookupResult.created_at).toLocaleString("zh-TW")
                  : "—"}
              </p>
            </div>
          )}

          <p
            style={{
              color: "#91a99e",
              fontSize: "12px",
              textAlign: "center",
              marginTop: "25px",
            }}
          >
            請妥善保管你的專屬查詢碼，不要分享給其他人。
          </p>
        </div>
      </div>
    </main>
  );
}
