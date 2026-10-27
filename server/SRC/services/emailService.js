const nodemailer = require("nodemailer");

const getClientUrl = () => {
  const url = process.env.CLIENT_URL;

  if (!url) {
    throw new Error("CLIENT_URL is not configured.");
  }

  return url.replace(/\/+$/, "");
};

const getTransporter = () => {
  const user = process.env.EMAIL_USER;
  const password = process.env.EMAIL_APP_PASSWORD;

  if (!user || !password) {
    throw new Error(
      "EMAIL_USER or EMAIL_APP_PASSWORD is not configured."
    );
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user,
      pass: password,
    },
  });
};

const sendEmail = async ({ to, subject, text, html }) => {
  const transporter = getTransporter();

  const result = await transporter.sendMail({
    from: `"AI Mock Interview" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    text,
    html,
  });

  console.log("EMAIL PROVIDER: Gmail SMTP");
  console.log("Email accepted by SMTP server.");

  return result;
};

// Send email verification link
const sendVerificationEmail = async (email, token) => {
  if (!email || !token) {
    throw new Error("Email and verification token are required.");
  }

  const verificationUrl =
    `${getClientUrl()}/verify-email?token=${encodeURIComponent(token)}`;

  await sendEmail({
    to: email,
    subject: "Verify your AI Mock Interview account",
    text: `Verify your email using this link: ${verificationUrl}\n\nThis link expires in 15 minutes.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2>Verify your email</h2>
        <p>Click below to verify your AI Mock Interview account.</p>
        <p>
          <a href="${verificationUrl}"
             style="display:inline-block;padding:12px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px">
            Verify Email
          </a>
        </p>
        <p>This link expires in 15 minutes.</p>
      </div>
    `,
  });
};

// Send password-reset link
const sendPasswordResetEmail = async (email, token) => {
  if (!email || !token) {
    throw new Error("Email and reset token are required.");
  }

  const resetUrl =
    `${getClientUrl()}/reset-password?token=${encodeURIComponent(token)}`;

  await sendEmail({
    to: email,
    subject: "Reset your AI Mock Interview password",
    text: `Reset your password using this link: ${resetUrl}\n\nThis link expires in 15 minutes. If you did not request a reset, ignore this email.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2>Reset your password</h2>
        <p>We received a request to reset your AI Mock Interview password.</p>
        <p>
          <a href="${resetUrl}"
             style="display:inline-block;padding:12px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px">
            Reset Password
          </a>
        </p>
        <p>This link expires in 15 minutes.</p>
        <p>If you did not request a reset, ignore this email. Your password will remain unchanged.</p>
      </div>
    `,
  });
};

module.exports = {
  sendVerificationEmail,
  sendPasswordResetEmail,
};