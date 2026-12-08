
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error("缺少 Supabase 伺服器設定");
  }

  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function getServiceState(supabase) {
  const { data, error } = await supabase
    .from("service_control")
    .select("is_paused,reopen_at,pause_reason")
    .eq("id", true)
    .single();

  if (error) throw error;

  if (
    data.is_paused &&
    data.reopen_at &&
    new Date(data.reopen_at).getTime() <= Date.now()
  ) {
    const { data: reopened, error: updateError } =
      await supabase
        .from("service_control")
        .update({
          is_paused: false,
          reopen_at: null,
          updated_at: new Date().toISOString(),
          updated_by: "自動恢復",
        })
        .eq("id", true)
        .select("is_paused,reopen_at,pause_reason")
        .single();

    if (updateError) throw updateError;
    return reopened;
  }

  return data;
}

export async function POST(request) {
  try {
    const body = await request.json();

    const playerId =
      typeof body.playerId === "string"
        ? body.playerId.trim()
        : "";

    const category = body.orderCategory;
    const orderType = body.orderType;
    const runs = Number(body.runs);
    const trackingToken = body.trackingToken;

    if (!playerId) {
      return NextResponse.json(
        { error: "請輸入玩家 ID" },
        { status: 400 }
      );
    }

    const options = {
      "一般副本": [
        "火焰", "冰凍", "地震", "燈光", "暗",
        "蜘蛛", "岩漿", "佛", "沙子"
      ],
      "高級副本": ["鳳凰", "糯米"],
      "地牢": ["一般", "困難"],
    };

    const maxRuns =
      category === "高級副本" ? 4 :
      category === "地牢" ? 2 :
      category === "一般副本" ? 5 : 0;

    if (
      !options[category] ||
      !options[category].includes(orderType) ||
      !Number.isInteger(runs) ||
      runs < 1 ||
      runs > maxRuns
    ) {
      return NextResponse.json(
        { error: "訂單內容不正確，請重新選擇。" },
        { status: 400 }
      );
    }

    if (
      typeof trackingToken !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trackingToken)
    ) {
      return NextResponse.json(
        { error: "訂單查詢碼格式錯誤" },
        { status: 400 }
      );
    }

    const supabase = getAdminClient();

    // 檢查全站服務狀態
    const service = await getServiceState(supabase);

    if (service.is_paused) {
      return NextResponse.json(
        {
          error:
            service.pause_reason ||
            "目前暫停接單，請稍後再試。",
          isPaused: true,
          reopenAt: service.reopen_at,
        },
        { status: 503 }
      );
    }

    // 最多允許 3 筆未完成訂單
    const { count, error: countError } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "approved"]);

    if (countError) throw countError;

    if ((count || 0) >= 3) {
      return NextResponse.json(
        { error: "目前接單名額已滿，請稍後再試。" },
        { status: 409 }
      );
    }

    const { error } = await supabase
      .from("orders")
      .insert({
        player_id: playerId,
        order_category: category,
        order_type: orderType,
        runs,
        tracking_token: trackingToken,
      });

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Order submission error:", error);

    return NextResponse.json(
      { error: "送單失敗，請稍後再試。" },
      { status: 500 }
    );
  }
}
