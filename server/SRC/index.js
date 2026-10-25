const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");

// Load .env BEFORE importing routes/services
dotenv.config();

const authRoutes = require("./routes/auth");
const interviewRoutes = require("./routes/interview");
const adminRoutes = require("./routes/admin");
const connectDB = require("./config/db");
const recruiterSimulatorRoutes = require("./routes/recruiterSimulator");
const resumeRoutes = require("./routes/resume");
const skillAssessmentRoutes = require("./routes/skillAssessment");
const placementReadinessRoutes = require("./routes/placementReadiness");
const peerChallengeRoutes = require("./routes/peerChallenge");
const mentorRoutes = require("./routes/mentor");
const app = express();

// Middleware
const cors = require("cors");

const allowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://groq-frontend-alpha.vercel.app",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/interview", interviewRoutes);
app.use("/api/skill-assessment", skillAssessmentRoutes);
app.use(
  "/api/peer-challenge",
  peerChallengeRoutes
);
app.use(
  "/api/recruiter-simulator",
  recruiterSimulatorRoutes
);
app.use("/api/mentor", mentorRoutes);
app.use("/api/resume", resumeRoutes);
app.use("/api/admin", adminRoutes);
// Home route
app.get("/", (req, res) => {
  res.send("Backend is running...");
});
app.use(
  "/api/placement-readiness",
  placementReadinessRoutes
);

const PORT = process.env.PORT || 5000;

// Connect MongoDB, then start server
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  });