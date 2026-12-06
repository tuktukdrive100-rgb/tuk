import { createMailTransport, getMailFrom } from "@/lib/mail";

export async function POST() {
  try {
    const transporter = createMailTransport();
 
    const info = await transporter.sendMail({
      from: getMailFrom("TukTukDrive"),
      to: "thilinaweerasinghe1@gmail.com", // test recipient
      subject: "TukTukDrive — SMTP Test (Zoho)",
      html: `
        <h2>Zoho SMTP is working 🎉</h2>
        <p>This is a test email sent via Zoho Mail.</p>
      `,
    });

    return new Response(JSON.stringify({ ok: true, id: info.messageId }), {
      status: 200,
    });
  } catch (err) {
    console.error("SMTP error:", err);
    return new Response(
      JSON.stringify({ ok: false, code: err.code, message: err.message }),
      { status: 500 }
    );
  }
}
