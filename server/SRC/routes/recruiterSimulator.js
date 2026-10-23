const express = require("express");

const {
  createSimulation,
  getSimulations,
  getSimulation,
  evaluateSimulation,
} = require("../controllers/recruiterSimulatorController");

const { protect , authorize} = require("../middleware/auth");

const router = express.Router();

router.post("/create", protect,authorize("admin"), createSimulation);

router.post("/:id/evaluate", protect, evaluateSimulation);

router.get("/", protect, getSimulations);

router.get("/:id", protect, getSimulation);

module.exports = router;