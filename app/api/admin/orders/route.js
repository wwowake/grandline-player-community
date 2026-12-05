import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "../../../../lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // 先確認登入身分
    const authClient = await createServerClient();
    const {
      data: { user },
      error,
    } = await authClient.auth.getUser();

    if (error || !user) {
      return NextResponse.json(
        { error: "請先登入" },
        { status: 401 }
      );
    }

    // 再確認是否為指定管理員
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const userEmail = user.email?.trim().toLowerCase();

    if (!adminEmail || userEmail !== adminEmail) {
      return NextResponse.json(
        { error: "沒有管理員權限" },
        { status: 403 }
      );
    }

    // 使用僅限伺服器的秘密金鑰讀取訂單
    const secretKey = process.env.SUPABASE_SECRET_KEY;

    if (!secretKey) {
      throw new Error("缺少伺服器金鑰設定");
    }

    const adminClient = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      secretKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const { data, error: dbError } = await adminClient
      .from("orders")
      .select("id,created_at,customer_name,contact_method,contact_value,game,service_type,description,preferred_time,status,player_id,order_category,order_type,runs")
      .order("created_at", { ascending: false });

    if (dbError) {
      throw dbError;
    }

    return NextResponse.json({ orders: data });
  } catch (error) {
    console.error("Admin orders error:", error);

    return NextResponse.json(
      { error: "讀取訂單失敗" },
      { status: 500 }
    );
  }
}
