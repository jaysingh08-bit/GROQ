
const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/auth");

const {
  getAllUsers,
  updateUserRole,
  setUserActiveStatus
} = require("../controllers/adminController");

router.patch(
  "/users/:id/status",
  protect,
  authorize("admin"),
  setUserActiveStatus
);

// Admin dashboard
router.get("/dashboard", protect, authorize("admin"), (req, res) => {
  res.status(200).json({
    message: "Welcome to the Admin Dashboard",
    user: req.user,
  });
});

// Get all users
router.get("/users", protect, authorize("admin"), getAllUsers);

// Update a user's role
router.patch(
  "/users/:id/role",
  protect,
  authorize("admin"),
  updateUserRole
);

module.exports = router;
