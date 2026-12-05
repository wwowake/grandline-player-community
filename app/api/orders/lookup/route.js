
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const { trackingToken } = await request.json();

    if (
      typeof trackingToken !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        trackingToken.trim()
      )
    ) {
      return NextResponse.json(
        { error: "查詢碼格式錯誤" },
        { status: 400 }
      );
    }

    const secretKey = process.env.SUPABASE_SECRET_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

    if (!secretKey || !supabaseUrl) {
      throw new Error("缺少伺服器環境設定");
    }

    const supabase = createClient(supabaseUrl, secretKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data, error } = await supabase
      .from("orders")
      .select(
        "player_id, order_category, order_type, runs, status, created_at"
      )
      .eq("tracking_token", trackingToken.trim())
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return NextResponse.json(
        { error: "查無此訂單，請確認查詢碼。" },
        { status: 404 }
      );
    }

    return NextResponse.json({ order: data });
  } catch (error) {
    console.error("Order lookup error:", error);

    return NextResponse.json(
      { error: "查詢失敗，請稍後再試。" },
      { status: 500 }
    );
  }
}
