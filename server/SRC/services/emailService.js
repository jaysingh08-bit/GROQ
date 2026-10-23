
const nodemailer = require("nodemailer");

const createTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
    throw new Error("Email service is not configured.");
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD,
    },
  });
};

const getClientUrl = () => {
  return (process.env.CLIENT_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
};

// Send email verification link
const sendVerificationEmail = async (email, token) => {
  if (!email || !token) {
    throw new Error("Email and verification token are required.");
  }

  const verificationUrl =
    `${getClientUrl()}/verify-email?token=${encodeURIComponent(token)}`;

  const transporter = createTransporter();

  await transporter.sendMail({
    from: `"AI Mock Interview" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Verify your AI Mock Interview account",
    text: `Verify your email using this link: ${verificationUrl}\n\nThis link expires in 15 minutes.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h2>Verify your email</h2>
        <p>Click the button below to verify your AI Mock Interview account.</p>
        <p>
          <a href="${verificationUrl}"
             style="display:inline-block;padding:12px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px">
            Verify Email
          </a>
        </p>
        <p>This link expires in 15 minutes.</p>
        <p>If you did not create this account, you can ignore this email.</p>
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

  const transporter = createTransporter();

  await transporter.sendMail({
    from: `"AI Mock Interview" <${process.env.EMAIL_USER}>`,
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
