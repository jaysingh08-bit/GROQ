
const express = require("express");
const router = express.Router();

const {
  register,
  verifyEmail,
  resendVerificationEmail,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  getLoginHistory,
  logout,
} = require("../controllers/authController");
const { protect } = require("../middleware/auth");

// Register a new account
router.post("/register", register);

// Verify email address
router.get("/verify-email", verifyEmail);
router.post("/resend-verification", (req, res, next) => {
  console.log("RESEND ROUTE HIT");
  next();
}, resendVerificationEmail);

// Login
router.post("/login", login);

// Get current authenticated user
router.get("/me", protect, getMe);

// Request password reset
router.post("/forgot-password", forgotPassword);

// Reset password
router.post("/reset-password", resetPassword);

// Get login history
router.get("/login-history", protect, getLoginHistory);

// Logout and invalidate the current session
router.post("/logout", protect, logout);

module.exports = router;