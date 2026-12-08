
"use client";

import { useEffect, useState } from "react";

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

const backgroundImage =
  "url('/34094327-6283-4BE8-81E1-F71A5E676B78.png')";

function formatTaiwanTime(value) {
  if (!value) return "尚未設定";

  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}

function getFee(category, type, runs) {
  const count = Number(runs);

  if (category === "一般副本") {
    if (count <= 2) return { text: "免費", color: "#42e69a" };
    if (count === 3) return { text: "百萬果 × 1", color: "#ffad42" };
    return { text: "紅果 × 1", color: "#ff6262" };
  }

  if (category === "高級副本") {
    if (count === 1) {
      return {
        text: "玩家自行負擔門票，代打免費",
        color: "#42e69a",
      };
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
  const [service, setService] = useState(null);
  const [serviceLoading, setServiceLoading] = useState(true);
  const [serviceError, setServiceError] = useState("");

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
    category === "高級副本" ? 4 :
    category === "地牢" ? 2 : 5;

  const fee = getFee(category, orderType, runs);

  async function loadServiceStatus() {
    try {
      const response = await fetch("/api/service", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "無法讀取服務狀態");
      }

      setService(data);
      setServiceError("");
    } catch (error) {
      setServiceError(error.message || "無法讀取服務狀態");
    } finally {
      setServiceLoading(false);
    }
  }

  useEffect(() => {
    loadServiceStatus();

    const timer = setInterval(loadServiceStatus, 15000);

    return () => clearInterval(timer);
  }, []);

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
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: playerId.trim(),
          orderCategory: category,
          orderType,
          runs: Number(runs),
          trackingToken: crypto.randomUUID(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        if (response.status === 503) {
          await loadServiceStatus();
        }

        alert(result.error || "送單失敗，請稍後再試。");
        return;
      }

      alert(
        "訂單成功送出！目前狀態：待審核。\\n\\n請保存你的專屬訂單查詢碼。"
      );

      setPlayerId("");
      setCategory("一般副本");
      setOrderType("火焰");
      setRuns("1");
      setAcceptedRules(false);
    } catch (error) {
      console.error(error);
      alert("目前無法送出訂單，請稍後再試。");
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
    border: "1px solid #8064ad",
    borderRadius: "10px",
    marginTop: "8px",
    fontSize: "16px",
    background: "#17132b",
    color: "#ffffff",
    boxSizing: "border-box",
  };

  const labelStyle = {
    display: "block",
    fontWeight: "bold",
    marginTop: "19px",
    color: "#e5d6ff",
  };

  const panelStyle = {
    background: "rgba(12, 8, 30, 0.82)",
    border: "1px solid rgba(190, 150, 255, 0.55)",
    borderRadius: "15px",
    padding: "18px",
    marginTop: "20px",
  };

  const pageStyle = {
    minHeight: "100vh",
    padding: "22px 14px 40px",
    backgroundImage:
      `linear-gradient(rgba(10, 5, 25, 0.25), rgba(10, 5, 25, 0.55)), ${backgroundImage}`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundAttachment: "fixed",
    fontFamily: "Arial, sans-serif",
    color: "#ffffff",
  };

  // 尚在讀取服務狀態時，不顯示送單頁面
  if (serviceLoading) {
    return (
      <main style={pageStyle}>
        <div style={{ ...panelStyle, maxWidth: "540px", margin: "100px auto" }}>
          <h1 style={{ color: "#e1c5ff" }}>GRAND LINE PLAYER COMMUNITY</h1>
          <p>正在確認全站服務狀態，請稍候……</p>
        </div>
      </main>
    );
  }

  // 無法確認服務狀態時，採取保守方式，不開放送單
  if (serviceError || !service) {
    return (
      <main style={pageStyle}>
        <div style={{ ...panelStyle, maxWidth: "540px", margin: "70px auto" }}>
          <h1 style={{ color: "#e1c5ff" }}>系統暫時無法連線</h1>
          <p>目前無法確認服務狀態，暫時不開放新訂單。</p>
          <p style={{ color: "#ff9aaa" }}>{serviceError}</p>
          <button
            onClick={loadServiceStatus}
            style={{ ...inputStyle, cursor: "pointer" }}
          >
            重新確認
          </button>
        </div>
      </main>
    );
  }

  // 維護模式：整個客戶端只顯示維護公告
  if (service.isPaused) {
    return (
      <main style={pageStyle}>
        <div style={{ maxWidth: "540px", margin: "65px auto" }}>
          <div
            style={{
              textAlign: "center",
              fontSize: "12px",
              letterSpacing: "4px",
              color: "#e5d2ff",
            }}
          >
            GRAND LINE PLAYER COMMUNITY
          </div>

          <section
            style={{
              ...panelStyle,
              marginTop: "25px",
              padding: "25px 20px",
              textAlign: "center",
              boxShadow: "0 0 35px rgba(150, 90, 255, 0.25)",
            }}
          >
            <div style={{ fontSize: "48px", marginBottom: "12px" }}>
              🌙
            </div>

            <h1
              style={{
                color: "#ead4ff",
                fontSize: "27px",
                textShadow: "0 0 15px rgba(190,130,255,.5)",
              }}
            >
              暫停服務中
            </h1>

            <div
              style={{
                border: "1px solid #ff617b",
                background: "rgba(120, 15, 45, 0.35)",
                color: "#ff9bad",
                padding: "14px",
                borderRadius: "10px",
                fontWeight: "bold",
                margin: "20px 0",
              }}
            >
              ● 目前暫停接受新訂單
            </div>

            <h2 style={{ color: "#e5d2ff", fontSize: "19px" }}>
              維護公告
            </h2>

            <div
              style={{
                background: "rgba(15, 10, 35, 0.7)",
                border: "1px solid #8064ad",
                borderRadius: "10px",
                padding: "16px",
                lineHeight: "1.8",
                overflowWrap: "anywhere",
              }}
            >
              {service.reason || "系統維護中，暫停接受新訂單。"}
            </div>

            <h2 style={{ color: "#e5d2ff", fontSize: "18px", marginTop: "25px" }}>
              預計恢復時間
            </h2>

            <p
              style={{
                color: "#d6adff",
                fontSize: "19px",
                fontWeight: "bold",
                lineHeight: "1.7",
              }}
            >
              {service.reopenAt
                ? formatTaiwanTime(service.reopenAt)
                : "尚未設定，請等待管理員公告"}
            </p>

            <p style={{ color: "#c9bddb", fontSize: "13px", lineHeight: "1.8" }}>
              目前網站暫停服務，訂單提交及查詢入口暫時關閉。
              服務恢復後即可重新使用，感謝你的耐心等候。
            </p>

            <div
              style={{
                marginTop: "25px",
                padding: "12px",
                borderTop: "1px solid rgba(190,150,255,.35)",
                color: "#bca8d7",
                fontSize: "12px",
              }}
            >
              GRAND LINE PLAYER COMMUNITY
              <br />
              SERVICE TEMPORARILY UNAVAILABLE
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main
      style={{
        ...pageStyle,
        paddingTop: "18px",
      }}
    >
      <div style={{ maxWidth: "540px", margin: "0 auto" }}>
        <div
          style={{
            textAlign: "center",
            fontSize: "12px",
            color: "#ffaaaa",
            padding: "8px",
            background: "rgba(35,10,30,0.82)",
            border: "1px solid #a83e70",
            borderRadius: "8px",
          }}
        >
          網站公告｜送單前請先閱讀最新水果規則及確認同意。
        </div>

        <div
          style={{
            ...panelStyle,
            background: "rgba(12, 8, 30, 0.86)",
            border: "1px solid rgba(190,150,255,.55)",
            borderRadius: "20px",
            padding: "22px",
          }}
        >
          <header style={{ textAlign: "center" }}>
            <div style={{ fontSize: "12px", color: "#d6adff", letterSpacing: "4px" }}>
              GRAND LINE
            </div>

            <h1 style={{ fontSize: "25px", color: "#e1c5ff", margin: "8px 0" }}>
              GRAND LINE PLAYER COMMUNITY
            </h1>

            <p style={{ color: "#d0c1e5", fontSize: "14px" }}>
              玩家副本接單系統
            </p>
          </header>

          <hr style={{ borderColor: "#8064ad", margin: "20px 0" }} />

          <h2 style={{ color: "#e1c5ff", fontSize: "21px" }}>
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
                <option key={item} value={item}>{item}</option>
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
                <option key={item} value={item}>{item}</option>
              ))}
            </select>

            <label style={labelStyle}>代打次數</label>
            <select
              style={inputStyle}
              value={runs}
              onChange={(e) => setRuns(e.target.value)}
            >
              {Array.from({ length: maxRuns }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n} 次</option>
              ))}
            </select>

            <div style={panelStyle}>
              <div style={{ color: "#e5d2ff", fontWeight: "bold" }}>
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
                border: "1px solid #ff617b",
                borderRadius: "10px",
                background: "rgba(65, 12, 35, 0.5)",
              }}
            >
              <div style={{ color: "#ff8298", fontWeight: "bold", fontSize: "18px", textAlign: "center" }}>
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
                background: loading || !acceptedRules ? "#52645c" : "#8b4bd6",
                color: "#ffffff",
                fontSize: "17px",
                fontWeight: "bold",
                cursor: loading || !acceptedRules ? "not-allowed" : "pointer",
              }}
            >
              {loading ? "送出中..." : "正式送出訂單"}
            </button>
          </form>

          <p style={{ color: "#c9bddb", fontSize: "12px", lineHeight: "1.7", marginTop: "13px" }}>
            訂單送出後將進入待審核，請保存專屬查詢碼。
          </p>

          <hr style={{ borderColor: "#8064ad", margin: "24px 0" }} />

          <h2 style={{ color: "#e1c5ff", fontSize: "20px" }}>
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
                border: "1px solid #c49aff",
                borderRadius: "10px",
                background: "#39205b",
                color: "#ead7ff",
                fontSize: "16px",
                fontWeight: "bold",
              }}
            >
              {lookupLoading ? "查詢中..." : "查詢訂單"}
            </button>
          </form>

          {lookupError && (
            <p style={{ color: "#ff8298", marginTop: "15px" }}>
              {lookupError}
            </p>
          )}

          {lookupResult && (
            <div style={panelStyle}>
              <h3 style={{ color: "#e1c5ff", marginTop: 0 }}>
                訂單查詢結果
              </h3>
              <p>玩家 ID：{lookupResult.player_id}</p>
              <p>分類：{lookupResult.order_category}</p>
              <p>項目：{lookupResult.order_type}</p>
              <p>次數：{lookupResult.runs}</p>
              <p>狀態：{statusNames[lookupResult.status] || lookupResult.status}</p>
              <p>
                建立時間：
                {lookupResult.created_at
                  ? new Date(lookupResult.created_at).toLocaleString("zh-TW")
                  : "—"}
              </p>
            </div>
          )}

          <p style={{ color: "#c9bddb", fontSize: "12px", textAlign: "center", marginTop: "25px" }}>
            請妥善保管你的專屬查詢碼，不要分享給其他人。
          </p>
        </div>
      </div>
    </main>
  );
}
