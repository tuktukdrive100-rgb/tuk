import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/config/firebase";

const ONEPAY_CHECKOUT_URL = "https://api.onepay.lk/v3/checkout/link/";
const FX_RATE_URL = "https://open.er-api.com/v6/latest/USD";

function computeHash(appId: string, currency: string, amount: string, hashSalt: string) {
  return crypto.createHash("sha256").update(`${appId}${currency}${amount}${hashSalt}`).digest("hex");
}

// CBSL rules forbid Sri Lankan businesses from charging USD to Sri Lankan
// residents, so we use the driving-license country as a residency proxy and
// charge those bookings in LKR instead.
function isSriLankanResident(licenseCountry: string | undefined) {
  const normalized = (licenseCountry || "").trim().toLowerCase();
  return normalized === "sri lanka" || normalized === "srilanka" || normalized === "lk";
}

async function fetchUsdToLkrRate(): Promise<number> {
  const res = await fetch(FX_RATE_URL);
  const data = await res.json().catch(() => ({}));
  const rate = data?.rates?.LKR;
  if (!res.ok || typeof rate !== "number") {
    throw new Error("Unable to fetch USD to LKR exchange rate.");
  }
  return rate;
}

export async function POST(req: Request) {
  try {
    const appId = process.env.ONEPAY_APP_ID;
    const hashSalt = process.env.ONEPAY_HASH_SALT;
    const apiToken = process.env.ONEPAY_API_TOKEN;
    const siteUrl = process.env.SITE_URL || "https://tuktukdrive.com";

    if (!appId || !hashSalt || !apiToken) {
      return NextResponse.json({ error: "OnePay is not configured on the server." }, { status: 500 });
    }

    const body = await req.json();
    const { docId, bookingId, amount, name, email, whatsapp, origin, licenseCountry } = body;

    if (!docId || !bookingId || !amount || !email) {
      return NextResponse.json({ error: "Missing required booking details." }, { status: 400 });
    }

    let currency = "USD";
    let payableAmount = Number(amount);

    if (isSriLankanResident(licenseCountry)) {
      try {
        const rate = await fetchUsdToLkrRate();
        currency = "LKR";
        payableAmount = payableAmount * rate;
      } catch (e) {
        console.error("OnePay FX rate fetch error:", e);
        return NextResponse.json(
          { error: "Unable to process payment currency right now. Please try again shortly." },
          { status: 502 }
        );
      }
    }

    const formattedAmount = payableAmount.toFixed(2);

    const [firstName, ...rest] = String(name || "Guest").trim().split(" ");
    const lastName = rest.join(" ") || "Customer";
    const redirectOrigin = origin || siteUrl;

    const payload = {
      app_id: appId,
      amount: Number(formattedAmount),
      currency,
      hash: computeHash(appId, currency, formattedAmount, hashSalt),
      // OnePay requires a 10-21 char reference; bookingId (e.g. "BK0001") is
      // too short, so use the Firestore doc id instead (always 20 chars).
      reference: docId,
      customer_first_name: firstName,
      customer_last_name: lastName,
      customer_phone_number: whatsapp || "+94000000000",
      customer_email: email,
      transaction_redirect_url: `${redirectOrigin}/payment-success?docId=${encodeURIComponent(
        docId
      )}&orderId=${encodeURIComponent(bookingId)}&gateway=onepay`,
    };

    const res = await fetch(ONEPAY_CHECKOUT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // OnePay expects the raw token as-is, not a "Bearer " prefixed value.
        Authorization: apiToken,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    const redirectUrl = data?.data?.gateway?.redirect_url;
    const onepayTransactionId = data?.data?.ipg_transaction_id;

    if (!res.ok || !redirectUrl || !onepayTransactionId) {
      console.error("OnePay checkout link error:", res.status, data);
      return NextResponse.json(
        { error: data?.message || "Failed to create OnePay checkout link." },
        { status: 502 }
      );
    }

    // Store the transaction id now so /payment-success can verify status
    // by reading the booking doc, instead of relying on whatever OnePay
    // appends to the return URL.
    await updateDoc(doc(db, "bookings", docId), { onepayTransactionId });

    return NextResponse.json({ redirect_url: redirectUrl });
  } catch (e) {
    console.error("OnePay checkout error:", e);
    return NextResponse.json({ error: "Server error creating OnePay checkout." }, { status: 500 });
  }
}
