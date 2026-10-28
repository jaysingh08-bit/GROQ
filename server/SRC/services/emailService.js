const https = require("https");

const getClientUrl = () => {
  const url = process.env.CLIENT_URL;

  if (!url) {
    throw new Error("CLIENT_URL is not configured.");
  }

  return url.replace(/\/+$/, "");
};

const sendEmail = async ({ to, subject, text, html }) => {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.EMAIL_USER;

  if (!apiKey) {
    throw new Error("BREVO_API_KEY is not configured.");
  }

  if (!senderEmail) {
    throw new Error("EMAIL_USER is not configured.");
  }

  const payload = JSON.stringify({
    sender: {
      name: "AI Mock Interview",
      email: senderEmail,
    },
    to: [{ email: to }],
    subject,
    textContent: text,
    htmlContent: html,
  });

  return new Promise((resolve, reject) => {
    const request = https.request(
      {
        hostname: "api.brevo.com",
        path: "/v3/smtp/email",
        method: "POST",
        headers: {
          "api-key": apiKey,
          "accept": "application/json",
          "content-type": "application/json",
          "content-length": Buffer.byteLength(payload),
        },
        timeout: 20000,
      },
      (response) => {
        let data = "";

        response.setEncoding("utf8");

        response.on("data", (chunk) => {
          data += chunk;
        });

        response.on("end", () => {
          if (
            response.statusCode >= 200 &&
            response.statusCode < 300
          ) {
            console.log("EMAIL PROVIDER: Brevo HTTP API");
            console.log("Brevo accepted the email request.");
            resolve(data ? JSON.parse(data) : {});
          } else {
            console.error("BREVO EMAIL ERROR:", {
              statusCode: response.statusCode,
              response: data,
            });

            reject(
              new Error(
                `Brevo email request failed with HTTP ${response.statusCode}`
              )
            );
          }
        });
      }
    );

    request.on("timeout", () => {
      request.destroy(new Error("Brevo API request timed out."));
    });

    request.on("error", (error) => {
      console.error("BREVO CONNECTION ERROR:", error.message);
      reject(error);
    });

    request.write(payload);
    request.end();
  });
};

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
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#222;">
        <h2>Verify your email</h2>
        <p>Welcome to AI Mock Interview!</p>
        <p>Click below to verify your email address.</p>
        <p>
          <a href="${verificationUrl}" style="background:#2563eb;color:#fff;padding:12px 22px;text-decoration:none;border-radius:6px;display:inline-block;">
            Verify Email
          </a>
        </p>
        <p>This link expires in 15 minutes.</p>
      </div>
    `,
  });
};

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
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#222;">
        <h2>Reset your password</h2>
        <p>Use the button below to reset your password.</p>
        <p>
          <a href="${resetUrl}" style="background:#2563eb;color:#fff;padding:12px 22px;text-decoration:none;border-radius:6px;display:inline-block;">
            Reset Password
          </a>
        </p>
        <p>This link expires in 15 minutes.</p>
        <p>If you did not request a reset, ignore this email.</p>
      </div>
    `,
  });
};

module.exports = {
  sendVerificationEmail,
  sendPasswordResetEmail,
};