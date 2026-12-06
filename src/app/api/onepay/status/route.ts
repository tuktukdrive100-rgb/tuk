import { NextResponse } from "next/server";

const ONEPAY_STATUS_URL = "https://api.onepay.lk/v3/transaction/status/";

export async function POST(req: Request) {
  try {
    const appId = process.env.ONEPAY_APP_ID;
    const apiToken = process.env.ONEPAY_API_TOKEN;

    if (!appId || !apiToken) {
      return NextResponse.json({ error: "OnePay is not configured on the server." }, { status: 500 });
    }

    const { onepayTransactionId } = await req.json();
    if (!onepayTransactionId) {
      return NextResponse.json({ error: "Missing onepayTransactionId." }, { status: 400 });
    }

    const res = await fetch(ONEPAY_STATUS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // OnePay expects the raw token as-is, not a "Bearer " prefixed value.
        Authorization: apiToken,
      },
      body: JSON.stringify({
        app_id: appId,
        onepay_transaction_id: onepayTransactionId,
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      console.error("OnePay status check failed:", res.status, data);
      return NextResponse.json({ error: data?.message || "Status check failed." }, { status: 502 });
    }

    return NextResponse.json(data);
  } catch (e) {
    console.error("OnePay status error:", e);
    return NextResponse.json({ error: "Server error checking OnePay status." }, { status: 500 });
  }
}
