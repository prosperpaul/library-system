const express = require("express");
const router = express.Router();
const {
  createStudent,
  getStudents,
  getStudent,
  updateStudent,
} = require("../controllers/studentController");
const { validateStudent } = require("../middleware/validate");
const { protect, staffOnly } = require("../middleware/auth");

router.post("/", protect, staffOnly, ...validateStudent, createStudent);
router.get("/", protect, staffOnly, getStudents);
router.get("/:id", protect, staffOnly, getStudent);
router.put("/:id", protect, staffOnly, updateStudent);

module.exports = router;