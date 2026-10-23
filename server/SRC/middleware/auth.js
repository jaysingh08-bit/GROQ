
const User = require("../models/user");
const jwt = require("jsonwebtoken");
const Session = require("../models/session");

const protect = async (req, res, next) => {
  try {
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing in .env");
      return res.status(500).json({
        message: "Server authentication configuration error.",
      });
    }

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Not authorized. Token required.",
      });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        message: "Not authorized. Token required.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.id || !decoded.tokenId || !decoded.role) {
      return res.status(401).json({
        message: "Invalid session token.",
      });
    }

    // Find the active session
    const session = await Session.findOne({
      tokenId: decoded.tokenId,
      user: decoded.id,
    });

    if (!session) {
      return res.status(401).json({
        message: "Session is no longer active. Please log in again.",
      });
    }

    // Check session expiration
    if (!session.expiresAt || session.expiresAt <= new Date()) {
      await Session.deleteOne({ _id: session._id });

      return res.status(401).json({
        message: "Session has expired. Please log in again.",
      });
    }

    // Fetch the current user and role from the database
    const currentUser = await User.findById(decoded.id).select(
      "role isActive"
    );

    if (!currentUser) {
      await Session.deleteOne({ _id: session._id });

      return res.status(401).json({
        message: "User account not found. Please log in again.",
      });
    }

    // Reject deactivated accounts
    if (currentUser.isActive === false) {
      await Session.deleteOne({ _id: session._id });

      return res.status(403).json({
        message: "Your account is inactive or unavailable.",
      });
    }

    // Use the current database role, not the token's old role
    req.user = {
      id: currentUser._id.toString(),
      role: currentUser.role,
      tokenId: decoded.tokenId,
    };

    req.session = session;

    return next();
  } catch (error) {
    if (
      error.name === "TokenExpiredError" ||
      error.name === "JsonWebTokenError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        message:
          error.name === "TokenExpiredError"
            ? "Token has expired. Please log in again."
            : "Invalid authentication token.",
      });
    }

    console.error("Authentication middleware error:", error.message);

    return res.status(500).json({
      message: "Authentication could not be completed.",
    });
  }
};

// Role-based access control
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Not authenticated.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access denied. You do not have permission.",
      });
    }

    return next();
  };
};

module.exports = {
  protect,
  authorize,
};
