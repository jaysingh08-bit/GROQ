
const express = require("express");

const router = express.Router();

const { protect, authorize } = require("../middleware/auth");

// Mentor-only dashboard
router.get(
  "/dashboard",
  protect,
  authorize("mentor"),
  (req, res) => {
    res.status(200).json({
      message: "Welcome to the Mentor Dashboard",
      user: req.user,
    });
  }
);

module.exports = router;
