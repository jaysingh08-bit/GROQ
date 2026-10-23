const express = require("express");
const multer = require("multer");

const {
  uploadResume,
  getResume,
} = require("../controllers/resumeController");

const { protect } = require("../middleware/auth");

const router = express.Router();

// Store uploaded file in memory
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"));
    }
  },
});

// Upload and analyze resume
router.post(
  "/upload",
  protect,
  upload.single("resume"),
  uploadResume
);
router.get("/", protect, getResume);
module.exports = router;