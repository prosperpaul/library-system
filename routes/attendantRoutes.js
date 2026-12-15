const express = require("express");
const router = express.Router();
const {
  createAttendant,
  getAttendants,
  deleteAttendant,
} = require("../controllers/attendantController");
const { validateAttendant } = require("../middleware/validate");
const { protect, adminOnly, staffOnly } = require("../middleware/auth");

router.post("/", protect, adminOnly, ...validateAttendant, createAttendant);
router.get("/", protect, staffOnly, getAttendants);
router.delete("/:id", protect, adminOnly, deleteAttendant);

module.exports = router;