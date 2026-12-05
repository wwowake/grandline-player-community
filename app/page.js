
"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase/index";

const dungeonOptions = {
  "一般副本": [
    "火焰", "冰凍", "地震", "燈光", "暗",
    "蜘蛛", "岩漿", "佛", "沙子",
  ],
  "高級副本": ["鳳凰", "糯米"],
  "地牢": ["一般", "困難"],
};

const statusNames = {
  pending: "待審核",
  approved: "進行中",
  completed: "已完成",
  rejected: "已拒絕",
};

export default function Home() {
  const [playerId, setPlayerId] = useState("");
  const [category, setCategory] = useState("一般副本");
  const [orderType, setOrderType] = useState("火焰");
  const [runs, setRuns] = useState("1");
  const [loading, setLoading] = useState(false);

  const [trackingToken, setTrackingToken] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState("");

  const options = dungeonOptions[category];
  const maxRuns = category === "地牢" ? 2 : 5;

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

    setLoading(true);

    const newTrackingToken = crypto.randomUUID();

    const { error } = await supabase
      .from("orders")
      .insert({
        player_id: playerId.trim(),
        order_category: category,
        order_type: orderType,
        runs: Number(runs),
        tracking_token: newTrackingToken,
      });

    setLoading(false);

    if (error) {
      console.error(error);
      alert("送單失敗，請稍後再試。");
      return;
    }

    alert(
      "訂單成功送出！目前狀態：待審核。\n\n" +
      "你的專屬訂單查詢碼：\n" +
      newTrackingToken +
      "\n\n請保存這組查詢碼，之後查詢進度會用到。"
    );

    setPlayerId("");
    setCategory("一般副本");
    setOrderType("火焰");
    setRuns("1");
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
        headers: {
          "Content-Type": "application/json",
        },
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
    border: "1px solid #d5dbea",
    borderRadius: "10px",
    marginTop: "8px",
    fontSize: "16px",
    background: "#ffffff",
    color: "#172033",
    boxSizing: "border-box",
  };

  const labelStyle = {
    display: "block",
    fontWeight: "bold",
    marginTop: "20px",
    color: "#24324a",
  };

  const buttonStyle = {
    width: "100%",
    marginTop: "28px",
    padding: "15px",
    border: "none",
    borderRadius: "10px",
    background: "#2458a6",
    color: "#ffffff",
    fontSize: "17px",
    fontWeight: "bold",
    cursor: "pointer",
  };

  return (
    <main style={{
      minHeight: "100vh",
      padding: "30px 16px",
      background: "#f4f6fb",
      fontFamily: "Arial, sans-serif",
    }}>
      <div style={{
        maxWidth: "520px",
        margin: "0 auto",
        background: "#ffffff",
        padding: "25px",
        borderRadius: "18px",
        boxShadow: "0 5px 25px rgba(0,0,0,0.06)",
      }}>
        <h1 style={{
          textAlign: "center",
          fontSize: "25px",
          color: "#172b50",
        }}>
          GRAND LINE PLAYER COMMUNITY
        </h1>

        <p style={{ textAlign: "center", color: "#68758a" }}>
          玩家副本接單系統
        </p>

        <hr style={{
          border: "0",
          borderTop: "1px solid #e5e9f1",
        }} />

        <h2 style={{ color: "#172b50", fontSize: "21px" }}>
          玩家提交訂單
        </h2>

        <form onSubmit={handleSubmit}>
          <label style={labelStyle}>
            玩家 ID
            <input
              style={inputStyle}
              type="text"
              value={playerId}
              onChange={(e) => setPlayerId(e.target.value)}
              placeholder="請輸入遊戲玩家 ID"
              maxLength={100}
              required
            />
          </label>

          <label style={labelStyle}>
            副本分類
            <select
              style={inputStyle}
              value={category}
              onChange={(e) => changeCategory(e.target.value)}
            >
              <option>一般副本</option>
              <option>高級副本</option>
              <option>地牢</option>
            </select>
          </label>

          <label style={labelStyle}>
            選擇副本
            <select
              style={inputStyle}
              value={orderType}
              onChange={(e) => setOrderType(e.target.value)}
            >
              {options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <label style={labelStyle}>
            選擇場次
            <select
              style={inputStyle}
              value={runs}
              onChange={(e) => setRuns(e.target.value)}
            >
              {Array.from({ length: maxRuns }, (_, i) => i + 1).map(
                (number) => (
                  <option key={number} value={number}>
                    {number} 場
                  </option>
                )
              )}
            </select>
          </label>

          <button
            type="submit"
            disabled={loading}
            style={{
              ...buttonStyle,
              background: loading ? "#8993a5" : "#2458a6",
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "送單中..." : "正式送出訂單"}
          </button>
        </form>

        <p style={{
          marginTop: "20px",
          textAlign: "center",
          fontSize: "13px",
          color: "#8993a5",
        }}>
          訂單送出後將進入待審核，請保存專屬查詢碼
        </p>

        <hr style={{
          border: "0",
          borderTop: "1px solid #e5e9f1",
          margin: "30px 0",
        }} />

        <h2 style={{ color: "#172b50", fontSize: "21px" }}>
          查詢訂單進度
        </h2>

        <form onSubmit={handleLookup}>
          <label style={labelStyle}>
            專屬訂單查詢碼
            <input
              style={inputStyle}
              type="text"
              value={trackingToken}
              onChange={(e) => setTrackingToken(e.target.value)}
              placeholder="請貼上送單後取得的查詢碼"
              maxLength={36}
            />
          </label>

          <button
            type="submit"
            disabled={lookupLoading}
            style={{
              ...buttonStyle,
              background: lookupLoading ? "#8993a5" : "#16805d",
              cursor: lookupLoading ? "not-allowed" : "pointer",
            }}
          >
            {lookupLoading ? "查詢中..." : "查詢我的訂單"}
          </button>
        </form>

        {lookupError && (
          <p style={{
            marginTop: "18px",
            padding: "12px",
            background: "#fff0f0",
            color: "#b42318",
            borderRadius: "10px",
          }}>
            {lookupError}
          </p>
        )}

        {lookupResult && (
          <div style={{
            marginTop: "22px",
            padding: "18px",
            background: "#f4f6fb",
            borderRadius: "12px",
            color: "#24324a",
          }}>
            <h3 style={{ marginTop: 0, color: "#172b50" }}>
              訂單查詢結果
            </h3>

            <p>玩家 ID：{lookupResult.player_id}</p>
            <p>分類：{lookupResult.order_category}</p>
            <p>項目：{lookupResult.order_type}</p>
            <p>次數：{lookupResult.runs}</p>
            <p>
              狀態：
              <strong>
                {statusNames[lookupResult.status] || lookupResult.status}
              </strong>
            </p>
            <p>
              建立時間：
              {new Date(lookupResult.created_at).toLocaleString("zh-TW")}
            </p>
          </div>
        )}

        <p style={{
          marginTop: "25px",
          textAlign: "center",
          fontSize: "12px",
          color: "#8993a5",
        }}>
          專屬查詢碼請妥善保管，不要分享給其他人
        </p>
      </div>
    </main>
  );
}
