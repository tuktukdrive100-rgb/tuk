"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/config/firebase";

type BillBreakdown = {
  perDayCharge: number;
  rentalDays: number;
  licenseChargePer: number;
  extrasTotal: number;
  pickupPrice: number;
  returnPrice: number;
  deposit: number;
};

type BookingDoc = {
  bookingId?: string;
  orderId?: string;
  status?: string;
  onepayTransactionId?: string;
  name?: string;
  email?: string;
  whatsapp?: string;
  pickup?: string;
  pickupDate?: string;
  pickupTime?: string;
  returnLoc?: string;
  returnDate?: string;
  returnTime?: string;
  tukCount?: number;
  licenseCount?: number;
  extras?: Record<string, number>;
  RentalPrice?: number;
  couponCode?: string;
  billBreakdown?: BillBreakdown;
};

export default function PaymentSuccessClient() {
  const searchParams = useSearchParams();
  const docId = searchParams.get("docId") || searchParams.get("orderId");
  const [status, setStatus] = useState<"loading" | "success" | "fail" | "missing">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!docId) {
      setStatus("missing");
      return;
    }

    const confirmBooking = async () => {
      try {
        const bookingRef = doc(db, "bookings", docId);
        const snap = await getDoc(bookingRef);

        if (!snap.exists()) {
          setStatus("fail");
          setMessage("We couldn't find this booking.");
          return;
        }

        const booking = snap.data() as BookingDoc;

        // Already processed (e.g. page refresh) - don't resend notifications.
        if (booking.status === "PAID") {
          setStatus("success");
          return;
        }

        // Set by /api/onepay/checkout right after creating the checkout link,
        // so we don't have to guess what OnePay appends to the return URL.
        const onepayTransactionId = booking.onepayTransactionId;
        if (!onepayTransactionId) {
          setStatus("fail");
          setMessage("Payment reference missing from this booking. Please contact support with your booking ID.");
          return;
        }

        const statusRes = await fetch("/api/onepay/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ onepayTransactionId }),
        });
        const statusData = await statusRes.json().catch(() => ({}));

        if (!statusRes.ok || statusData?.data?.status !== true) {
          setStatus("fail");
          setMessage("Payment could not be verified.");
          return;
        }

        await updateDoc(bookingRef, { status: "PAID", isBooked: true });

        const orderId = booking.orderId || booking.bookingId || docId;
        const totalRental = Number(booking.RentalPrice || 0);

        const emailPayload = {
          name: booking.name,
          email: booking.email,
          whatsapp: booking.whatsapp,
          pickup: booking.pickup,
          pickupDate: booking.pickupDate,
          pickupTime: booking.pickupTime,
          returnLoc: booking.returnLoc,
          returnDate: booking.returnDate,
          returnTime: booking.returnTime,
          tukCount: booking.tukCount,
          licenseCount: booking.licenseCount,
          orderId,
          totalRental,
          couponCode: booking.couponCode,
          billBreakdown: booking.billBreakdown,
          extrasCounts: booking.extras,
          mode: "PAID",
          messageType: "GUEST_CONFIRMATION",
          bookingId: booking.bookingId,
        };

        await fetch("/api/send-email/bookingEmail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(emailPayload),
        });

        await fetch("/api/send-email/opsNotify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            docId,
            orderId,
            totalRental,
            customer: { name: booking.name, email: booking.email, whatsapp: booking.whatsapp },
            pickup: { date: booking.pickupDate, time: booking.pickupTime, loc: booking.pickup },
            return: { date: booking.returnDate, time: booking.returnTime, loc: booking.returnLoc },
            status: "PAID",
          }),
        }).catch(() => {});

        await fetch("/api/send-email/bookingAdminMail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId,
            name: booking.name,
            email: booking.email,
            whatsapp: booking.whatsapp,
            pickup: booking.pickup,
            pickupDate: booking.pickupDate,
            pickupTime: booking.pickupTime,
            returnLoc: booking.returnLoc,
            returnDate: booking.returnDate,
            returnTime: booking.returnTime,
            tukCount: booking.tukCount,
            licenseCount: booking.licenseCount,
            totalRental,
            couponCode: booking.couponCode,
            extrasCounts: booking.extras,
            status: "PAID",
          }),
        });

        await fetch("/api/whatsapp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            template: "hello_world",
            langCode: "en_US",
            to: booking.whatsapp,
          }),
        });

        setStatus("success");
      } catch (err) {
        console.error("Payment confirmation failed:", err);
        setStatus("fail");
        setMessage("Something went wrong while confirming your booking.");
      }
    };

    confirmBooking();
  }, [docId, searchParams]);

  return (
    <main className="min-h-screen flex flex-col justify-center items-center text-center px-6 py-10">
      {status === "loading" && <p className="text-gray-600">🔄 Finalizing your booking...</p>}
      {status === "success" && (
        <>
          <h1 className="text-3xl font-bold text-green-600">🎉 Payment Successful!</h1>
          <p className="text-lg text-gray-700 mt-2">Your booking is confirmed. We’ll be in touch soon!</p>
        </>
      )}
      {status === "missing" && <p className="text-red-500">⚠️ Order ID is missing from the URL.</p>}
      {status === "fail" && (
        <>
          <h1 className="text-2xl font-bold text-red-600">❌ Payment Not Confirmed</h1>
          <p className="text-gray-700 mt-2">{message || "Something went wrong while confirming your booking."}</p>
        </>
      )}
    </main>
  );
}
