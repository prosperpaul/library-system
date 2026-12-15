const express = require("express");
const router = express.Router();
const { getUsers, setRole } = require("../controllers/userController");
const { protect, adminOnly } = require("../middleware/auth");

router.get("/", protect, adminOnly, getUsers);
router.patch("/:id/role", protect, adminOnly, setRole);

module.exports = router;
