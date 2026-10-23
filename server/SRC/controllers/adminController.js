
const User = require("../models/user");
const Session = require("../models/session");

const ALLOWED_ROLES = ["student", "mentor", "recruiter", "admin"];

// Get all users (Admin only)
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select(
        "-password -emailVerificationToken -resetPasswordToken"
      )
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Users fetched successfully",
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("Get all users error:", error);
    res.status(500).json({
      message: "Failed to fetch users",
    });
  }
};

// Change a user's role (Admin only)
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({
        message: "Invalid role",
      });
    }

    if (req.params.id === req.user.id && role !== "admin") {
      return res.status(400).json({
        message: "You cannot remove your own admin role",
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    user.role = role;
    await user.save();

    // Invalidate all existing sessions after a role change
    await Session.deleteMany({ user: user._id });

    res.status(200).json({
      message: "User role updated successfully. Please log in again.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Update user role error:", error);
    res.status(500).json({
      message: "Failed to update user role",
    });
  }
};

// Activate or deactivate a user (Admin only)
exports.setUserActiveStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "isActive must be true or false",
      });
    }

    if (req.params.id === req.user.id && isActive === false) {
      return res.status(400).json({
        message: "You cannot deactivate your own account",
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    user.isActive = isActive;
    await user.save();

    if (!isActive) {
      // Revoke every active session for this account
      await Session.deleteMany({ user: user._id });
    }

    res.status(200).json({
      message: isActive
        ? "User account activated successfully"
        : "User account deactivated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Set user active status error:", error);
    res.status(500).json({
      message: "Failed to update user account status",
    });
  }
};
