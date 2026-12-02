const express = require("express");
const router = express.Router();
const {
  createAttendant,
  getAttendants,
  deleteAttendant,
} = require("../controllers/attendantController");
const { validateAttendant } = require("../middleware/validate");
const { protect, adminOnly } = require("../middleware/auth");

router.post("/", protect, adminOnly, ...validateAttendant, createAttendant);
router.get("/", protect, getAttendants);
router.delete("/:id", protect, adminOnly, deleteAttendant);

module.exports = router;