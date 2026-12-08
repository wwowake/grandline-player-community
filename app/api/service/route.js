
import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "../../../lib/supabase/server";

export const dynamic = "force-dynamic";

function getAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!secretKey || !url) {
    throw new Error("缺少伺服器環境設定");
  }

  return createSupabaseClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function getServiceState(client) {
  const { data, error } = await client
    .from("service_control")
    .select("is_paused,reopen_at,pause_reason,updated_at,updated_by")
    .eq("id", true)
    .single();

  if (error) throw error;

  if (
    data.is_paused &&
    data.reopen_at &&
    new Date(data.reopen_at).getTime() <= Date.now()
  ) {
    const { data: reopened, error: updateError } = await client
      .from("service_control")
      .update({
        is_paused: false,
        reopen_at: null,
        updated_at: new Date().toISOString(),
        updated_by: "自動恢復",
      })
      .eq("id", true)
      .select("is_paused,reopen_at,pause_reason,updated_at,updated_by")
      .single();

    if (updateError) throw updateError;
    return reopened;
  }

  return data;
}

function formatState(data) {
  return {
    isPaused: data.is_paused,
    reopenAt: data.reopen_at,
    reason: data.pause_reason,
    updatedAt: data.updated_at,
    updatedBy: data.updated_by,
  };
}

export async function GET() {
  try {
    const data = await getServiceState(getAdminClient());

    return NextResponse.json(formatState(data), {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    console.error("Service status error:", error);

    return NextResponse.json(
      { error: "目前無法讀取服務狀態" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const authClient = await createServerClient();

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "請先登入管理員帳號" },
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

    const body = await request.json();

    if (typeof body.isPaused !== "boolean") {
      return NextResponse.json(
        { error: "服務狀態格式錯誤" },
        { status: 400 }
      );
    }

    let update;

    if (!body.isPaused) {
      update = {
        is_paused: false,
        reopen_at: null,
        updated_at: new Date().toISOString(),
        updated_by: userEmail,
      };
    } else {
      const reason =
        typeof body.reason === "string" ? body.reason.trim() : "";

      if (reason.length > 200) {
        return NextResponse.json(
          { error: "暫停原因最多 200 個字" },
          { status: 400 }
        );
      }

      let reopenAt = null;

      if (body.reopenAt) {
        const parsed = new Date(body.reopenAt);

        if (
          Number.isNaN(parsed.getTime()) ||
          parsed.getTime() <= Date.now()
        ) {
          return NextResponse.json(
            { error: "預約恢復時間必須是未來時間" },
            { status: 400 }
          );
        }

        reopenAt = parsed.toISOString();
      }

      update = {
        is_paused: true,
        reopen_at: reopenAt,
        pause_reason: reason || "系統維護中，暫停接受新訂單。",
        updated_at: new Date().toISOString(),
        updated_by: userEmail,
      };
    }

    const { data, error } = await getAdminClient()
      .from("service_control")
      .update(update)
      .eq("id", true)
      .select("is_paused,reopen_at,pause_reason,updated_at,updated_by")
      .single();

    if (error) throw error;

    return NextResponse.json(formatState(data));
  } catch (error) {
    console.error("Service control update error:", error);

    return NextResponse.json(
      { error: "更新服務狀態失敗，請稍後再試" },
      { status: 500 }
    );
  }
}
