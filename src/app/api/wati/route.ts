import { NextRequest, NextResponse } from "next/server";
import { supabaseServerClient } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  const signature = request.headers.get("x-wati-signature");
  const apiKey = process.env.WATI_WEBHOOK_SECRET;

  if (!apiKey || signature !== apiKey) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const supabase = supabaseServerClient();

  const { data, error } = await supabase.from("messages").insert({
    tenant_id: body.tenantId,
    branch_id: body.branchId,
    external_message_id: body.id,
    direction: body.direction,
    sender: body.from,
    recipient: body.to,
    content: body.content,
    metadata: body.metadata ?? {},
    status: "received"
  }).select("id").single();

  if (error) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: data.id });
}
