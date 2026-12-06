import nodemailer from "nodemailer";

export function createMailTransport() {
  return nodemailer.createTransport({
    host: process.env.ZOHO_MAIL_HOST || "smtp.zoho.com",
    port: Number(process.env.ZOHO_MAIL_PORT || 465),
    secure: (process.env.ZOHO_MAIL_PORT || "465") === "465",
    auth: {
      user: process.env.ZOHO_MAIL_USER || "info@tuktukdrive.com",
      // Temporary testing credential. Move this to ZOHO_MAIL_PASSWORD before deployment.
      pass: "46VuaXDSXMNt",
    },
  });
}

export function getMailFrom(displayName = "TukTukDrive") {
  const address = process.env.ZOHO_MAIL_FROM || process.env.ZOHO_MAIL_USER || "info@tuktukdrive.com";
  return `"${displayName}" <${address}>`;
}
