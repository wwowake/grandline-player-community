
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

export default function Home() {
  const [playerId, setPlayerId] = useState("");
  const [category, setCategory] = useState("一般副本");
  const [orderType, setOrderType] = useState("火焰");
  const [runs, setRuns] = useState("1");
  const [loading, setLoading] = useState(false);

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

    const trackingToken = crypto.randomUUID();

    const { error } = await supabase
      .from("orders")
      .insert({
        player_id: playerId.trim(),
        order_category: category,
        order_type: orderType,
        runs: Number(runs),
        tracking_token: trackingToken,
      });

    setLoading(false);

    if (error) {
      console.error(error);
      alert("送單失敗，請稍後再試。");
      return;
    }

    alert(
      "訂單成功送出！目前狀態：待審核。\n\n你的專屬訂單查詢碼：\n" +
      trackingToken +
      "\n\n請保存這組查詢碼，之後查詢進度會用到。"
    );

    setPlayerId("");
    setCategory("一般副本");
    setOrderType("火焰");
    setRuns("1");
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
  };

  const labelStyle = {
    display: "block",
    fontWeight: "bold",
    marginTop: "20px",
    color: "#24324a",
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
              width: "100%",
              marginTop: "28px",
              padding: "15px",
              border: "none",
              borderRadius: "10px",
              background: loading ? "#8993a5" : "#2458a6",
              color: "#ffffff",
              fontSize: "17px",
              fontWeight: "bold",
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
      </div>
    </main>
  );
}
