const nodemailer = require("nodemailer");

// Render's free plan blocks normal email ports, so when BREVO_API_KEY is set
// mail goes through Brevo's web API instead. Without it, Gmail is used
// (fine on your own computer or a paid server).
const FROM_EMAIL = process.env.EMAIL_FROM || process.env.EMAIL_USER;
const FROM_NAME = "LibraryOS";

let gmail;
function gmailTransport() {
  gmail ??= nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    // Fail in seconds rather than leave someone waiting on a blocked port.
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  return gmail;
}

const canSendEmail = () =>
  Boolean(FROM_EMAIL && (process.env.BREVO_API_KEY || process.env.EMAIL_PASS));

async function send({ to, subject, html, text }) {
  if (process.env.BREVO_API_KEY) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: { name: FROM_NAME, email: FROM_EMAIL },
        to: [{ email: to }],
        subject, htmlContent: html, textContent: text,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Email service refused the message (${res.status}): ${await res.text()}`);
    return;
  }
  await gmailTransport().sendMail({ from: `"${FROM_NAME}" <${FROM_EMAIL}>`, to, subject, html, text });
}

// Same colours as the app: bottle green and marigold.
const layout = (body) => `
  <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 32px; background: #E9F1EA; border-radius: 16px; color: #0F2A20;">
    <p style="margin: 0 0 24px; font-size: 20px; font-weight: 700; color: #0F3D2E;">LibraryOS</p>
    ${body}
  </div>`;

const sendPasswordResetEmail = (email, resetToken) => {
  const link = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
  return send({
    to: email,
    subject: "Set a new password - LibraryOS",
    text: `Open this link to set a new password. It works for one hour.\n\n${link}\n\nIf you did not ask for this, ignore this email.`,
    html: layout(`
      <p>Someone asked to set a new password for your LibraryOS account.</p>
      <a href="${link}" style="display: inline-block; margin: 16px 0; padding: 12px 22px; background: #FFC021; color: #0F2A20; border-radius: 10px; text-decoration: none; font-weight: 700;">Set a new password</a>
      <p style="color: #4A6256; font-size: 13px;">The link works for one hour. If you did not ask for this, ignore this email.</p>`),
  });
};

const sendLoginCodeEmail = (email, code) =>
  send({
    to: email,
    subject: `${code} is your LibraryOS code`,
    text: `Your LibraryOS sign-in code is ${code}. It works for 10 minutes.\n\nIf you did not try to sign in, change your password.`,
    html: layout(`
      <p>Your sign-in code is:</p>
      <p style="margin: 16px 0; font-size: 34px; font-weight: 700; letter-spacing: 8px;">${code}</p>
      <p style="color: #4A6256; font-size: 13px;">It works for 10 minutes. If you did not try to sign in, change your password.</p>`),
  });

module.exports = { canSendEmail, sendPasswordResetEmail, sendLoginCodeEmail };
