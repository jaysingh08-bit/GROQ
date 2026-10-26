
const User = require("../models/user");
const LoginActivity = require("../models/loginActivity");
const Session = require("../models/session");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const {
  sendVerificationEmail,
  sendPasswordResetEmail,
} = require("../services/emailService");

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME = 15 * 60 * 1000;
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;
const VERIFICATION_DURATION = 15 * 60 * 1000;
const RESET_PASSWORD_DURATION = 15 * 60 * 1000;

const generateToken = (user, tokenId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      tokenId,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

const isStrongPassword = (password) => {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
};

const getClientInfo = (req) => ({
  ipAddress: req.socket?.remoteAddress || "unknown",
  userAgent: req.get("user-agent") || "unknown",
});

const createSession = async (user, req) => {
  const tokenId = crypto.randomUUID();
  const { ipAddress, userAgent } = getClientInfo(req);

  await Session.create({
    user: user._id,
    tokenId,
    ipAddress,
    userAgent,
    expiresAt: new Date(Date.now() + SESSION_DURATION),
  });

  return tokenId;
};

// REGISTER
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      !name.trim() ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Name, email, and password are required.",
      });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({
        message:
          "Password must contain at least 8 characters, uppercase and lowercase letters, a number, and a special character.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Unable to register with this email address.",
      });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: "student",
      isEmailVerified: false,
      emailVerificationToken: crypto
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex"),
      emailVerificationExpires: new Date(
        Date.now() + VERIFICATION_DURATION
      ),
    });

    try {
      await sendVerificationEmail(user.email, verificationToken);
    } catch (emailError) {
      await User.deleteOne({ _id: user._id });

      console.error("Verification email delivery failed.");

      return res.status(503).json({
        message:
          "Registration could not be completed because the verification email could not be sent. Please try again.",
      });
    }

    return res.status(201).json({
      message:
        "Registration successful. Please check your email to verify your account.",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Unable to register with this email address.",
      });
    }

    console.error("Registration failed:", error.message);

    return res.status(500).json({
      message: "Registration could not be completed.",
    });
  }
};

// VERIFY EMAIL
exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;

    if (typeof token !== "string" || !token) {
      return res.status(400).json({
        message: "Verification token is required.",
      });
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const user = await User.findOne({
      emailVerificationToken: hashedToken,
      emailVerificationExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        message: "Verification token is invalid or expired.",
      });
    }

    if (user.isActive === false) {
      return res.status(400).json({
        message: "Verification cannot be completed for this account.",
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;

    await user.save();

    return res.status(200).json({
      message: "Email verified successfully. You can now log in.",
    });
  } catch (error) {
    console.error("Email verification failed:", error.message);

    return res.status(500).json({
      message: "Email verification could not be completed.",
    });
  }
};

// RESEND VERIFICATION EMAIL
exports.resendVerificationEmail = async (req, res) => {
  const genericMessage =
    "If the account exists and needs verification, a verification email will be sent.";

  try {
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!email) {
      return res.status(200).json({ message: genericMessage });
    }

    const user = await User.findOne({ email });

    if (
      !user ||
      user.isEmailVerified ||
      user.isActive === false
    ) {
      return res.status(200).json({ message: genericMessage });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");

    user.emailVerificationToken = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    user.emailVerificationExpires = new Date(
      Date.now() + VERIFICATION_DURATION
    );

    await user.save();

    try {
      await sendVerificationEmail(user.email, verificationToken);
    } catch (emailError) {
      user.emailVerificationToken = null;
      user.emailVerificationExpires = null;
      await user.save();

      console.error("Verification email delivery failed.");

      return res.status(503).json({
        message: "Email delivery is temporarily unavailable.",
      });
    }

    return res.status(200).json({ message: genericMessage });
  } catch (error) {
    console.error("Resending verification email failed:", error.message);

    return res.status(500).json({
      message: "The request could not be completed.",
    });
  }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }
console.log("Account lock diagnostic:", {
  failedLoginAttempts: user.failedLoginAttempts,
  lockUntil: user.lockUntil,
  currentTime: new Date(),
});
    if (user.lockUntil && user.lockUntil > new Date()) {
      return res.status(423).json({
        message: "Account temporarily locked. Please try again later.",
      });
    }

    if (user.lockUntil && user.lockUntil <= new Date()) {
      user.lockUntil = null;
      user.failedLoginAttempts = 0;
      await user.save();
    }

    const { ipAddress, userAgent } = getClientInfo(req);
    const passwordMatches = await user.comparePassword(password);
    console.log("Login diagnostic:", {
  userFound: Boolean(user),
  passwordMatches,
});

    if (!passwordMatches) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;

      await LoginActivity.create({
        user: user._id,
        ipAddress,
        userAgent,
        status: "failed",
        suspicious: false,
      });

      if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_TIME);
        user.failedLoginAttempts = 0;
        await user.save();

        return res.status(423).json({
          message: "Too many failed attempts. Account temporarily locked.",
        });
      }

      await user.save();

      return res.status(401).json({
        message: "Invalid email or password.",
        attemptsRemaining:
          MAX_LOGIN_ATTEMPTS - user.failedLoginAttempts,
      });
    }

    // Reject deactivated accounts before issuing a session
    if (user.isActive === false) {
      return res.status(403).json({
        message:
          "Your account is inactive. Please contact an administrator.",
      });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        message: "Please verify your email before logging in.",
      });
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    const previousLogin = await LoginActivity.findOne({
      user: user._id,
      status: "success",
    }).sort({ createdAt: -1 });

    const suspicious =
      !!previousLogin &&
      (previousLogin.ipAddress !== ipAddress ||
        previousLogin.userAgent !== userAgent);

    await LoginActivity.create({
      user: user._id,
      ipAddress,
      userAgent,
      status: "success",
      suspicious,
    });

    const tokenId = await createSession(user, req);
    const token = generateToken(user, tokenId);

    return res.status(200).json({
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
      suspiciousLogin: suspicious,
    });
  } catch (error) {
    console.error("Login failed:", error.message);

    return res.status(500).json({
      message: "Login could not be completed.",
    });
  }
};

// CURRENT USER
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "-password -emailVerificationToken -resetPasswordToken"
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    return res.status(200).json({ user });
  } catch (error) {
    console.error("Fetching current user failed:", error.message);

    return res.status(500).json({
      message: "Could not fetch user information.",
    });
  }
};

// FORGOT PASSWORD
exports.forgotPassword = async (req, res) => {
  const genericMessage =
    "If an account exists for this email, password-reset instructions will be sent.";

  try {
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!email) {
      return res.status(200).json({ message: genericMessage });
    }

    const user = await User.findOne({ email });

    if (!user || user.isActive === false) {
      return res.status(200).json({ message: genericMessage });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    user.resetPasswordExpires = new Date(
      Date.now() + RESET_PASSWORD_DURATION
    );

    await user.save();

    try {
      await sendPasswordResetEmail(user.email, resetToken);
    } 
     catch (emailError) {
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  await user.save();

  console.error(
    "Password-reset email delivery failed:",
    emailError.message
  );

  return res.status(200).json({ message: genericMessage });
}

    return res.status(200).json({ message: genericMessage });
  } catch (error) {
    console.error("Forgot-password request failed:", error.message);

    return res.status(200).json({ message: genericMessage });
  }
};

// RESET PASSWORD
exports.resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (
      typeof token !== "string" ||
      !token ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Reset token and new password are required.",
      });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({
        message:
          "Password must contain at least 8 characters, uppercase and lowercase letters, a number, and a special character.",
      });
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select("+password");

    if (!user) {
      return res.status(400).json({
        message: "Reset token is invalid or expired.",
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        message: "Your account is inactive.",
      });
    }

    user.password = password;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;

    await user.save();

    // Revoke all sessions after password reset
    await Session.deleteMany({ user: user._id });

    return res.status(200).json({
      message: "Password reset successfully. Please log in again.",
    });
  } catch (error) {
    console.error("Password reset failed:", error.message);

    return res.status(500).json({
      message: "Password could not be reset.",
    });
  }
};

// LOGIN HISTORY
exports.getLoginHistory = async (req, res) => {
  try {
    const history = await LoginActivity.find({
      user: req.user.id,
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .select("-__v");

    return res.status(200).json({ history });
  } catch (error) {
    console.error("Fetching login history failed:", error.message);

    return res.status(500).json({
      message: "Could not fetch login history.",
    });
  }
};

// LOGOUT
exports.logout = async (req, res) => {
  try {
    await Session.deleteOne({
      tokenId: req.user.tokenId,
      user: req.user.id,
    });

    return res.status(200).json({
      message: "Logged out successfully.",
    });
  } catch (error) {
    console.error("Logout failed:", error.message);

    return res.status(500).json({
      message: "Logout could not be completed.",
    });
  }
};
