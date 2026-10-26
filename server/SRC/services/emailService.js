const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

const getClientUrl = () => {
  const url = process.env.CLIENT_URL;

  if (!url) {
    throw new Error("CLIENT_URL is not configured.");
  }

  return url.replace(/\/+$/, "");
};
const getSender = () => {
  // Use a sender address verified in your Resend account.
  return process.env.EMAIL_FROM || "onboarding@resend.dev";
};

const sendEmail = async ({ to, subject, text, html }) => {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is not configured.");
  }

  console.log("EMAIL PROVIDER: Resend API");

  const result = await resend.emails.send({
    from: getSender(),
    to: [to],
    subject,
    text,
    html,
  });

  if (result.error) {
    console.error("Resend email error:", result.error.message);
    throw new Error(result.error.message);
  }

  return result.data;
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
    console.log("PASSWORD RESET URL BASE:", getClientUrl());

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