
import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "../../../../lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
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

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const userEmail = user.email?.trim().toLowerCase();

    if (!adminEmail || userEmail !== adminEmail) {
      return NextResponse.json(
        { error: "沒有管理員權限" },
        { status: 403 }
      );
    }

    const { orderId } = await request.json();

    if (
      typeof orderId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)
    ) {
      return NextResponse.json(
        { error: "訂單編號格式錯誤" },
        { status: 400 }
      );
    }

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

    const { data, error: dbError } = await adminClient.rpc(
      "admin_approve_order",
      { p_order_id: orderId }
    );

    if (dbError) {
      throw dbError;
    }

    if (!data?.ok) {
      if (data?.reason === "limit_reached") {
        return NextResponse.json(
          { error: "目前已有 3 筆進行中的訂單，暫時不能核准。" },
          { status: 409 }
        );
      }

      return NextResponse.json(
        { error: "訂單不存在，或目前不是待審核狀態。" },
        { status: 409 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Approve order error:", error);

    return NextResponse.json(
      { error: "核准訂單失敗" },
      { status: 500 }
    );
  }
}
