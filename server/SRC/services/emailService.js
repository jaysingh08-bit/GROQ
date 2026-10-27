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
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });
};

const sendEmail = async ({ to, subject, text, html }) => {
  const transporter = getTransporter();

  try {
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
  } catch (error) {
    console.error("EMAIL DELIVERY ERROR:", {
      code: error.code,
      command: error.command,
      responseCode: error.responseCode,
      response: error.response,
      message: error.message,
    });

    throw error;
  } finally {
    transporter.close();
  }
};

const sendVerificationEmail = async (email, token) => {
  if (!email || !token) {
    throw new Error(
      "Email and verification token are required."
    );
  }

  const verificationUrl =
    `${getClientUrl()}/verify-email?token=${encodeURIComponent(token)}`;

  await sendEmail({
    to: email,
    subject: "Verify your AI Mock Interview account",

    text: [
      "Welcome to AI Mock Interview!",
      "",
      "Verify your email using this link:",
      verificationUrl,
      "",
      "This link expires in 15 minutes.",
    ].join("\n"),

    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#222;">
        <h2>Verify your email</h2>
        <p>Welcome to AI Mock Interview!</p>
        <p>Click the button below to verify your email address.</p>
        <p style="margin:28px 0;">
          <a
            href="${verificationUrl}"
            style="background:#2563eb;color:#fff;padding:12px 22px;text-decoration:none;border-radius:6px;display:inline-block;"
          >
            Verify Email
          </a>
        </p>
        <p>This link expires in 15 minutes.</p>
        <p>If you did not create this account, you can ignore this email.</p>
      </div>
    `,
  });
};

const sendPasswordResetEmail = async (email, token) => {
  if (!email || !token) {
    throw new Error(
      "Email and reset token are required."
    );
  }

  const resetUrl =
    `${getClientUrl()}/reset-password?token=${encodeURIComponent(token)}`;

  await sendEmail({
    to: email,
    subject: "Reset your AI Mock Interview password",

    text: [
      "You requested a password reset.",
      "",
      "Reset your password using this link:",
      resetUrl,
      "",
      "This link expires in 15 minutes.",
      "If you did not request a reset, ignore this email.",
    ].join("\n"),

    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#222;">
        <h2>Reset your password</h2>
        <p>You requested a password reset for your AI Mock Interview account.</p>
        <p style="margin:28px 0;">
          <a
            href="${resetUrl}"
            style="background:#2563eb;color:#fff;padding:12px 22px;text-decoration:none;border-radius:6px;display:inline-block;"
          >
            Reset Password
          </a>
        </p>
        <p>This link expires in 15 minutes.</p>
        <p>If you did not request a reset, you can ignore this email.</p>
      </div>
    `,
  });
};

module.exports = {
  sendVerificationEmail,
  sendPasswordResetEmail,
};