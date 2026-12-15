const express = require("express");
const router = express.Router();
const {
  createAuthor,
  getAuthors,
  getAuthor,
  updateAuthor,
  deleteAuthor,
} = require("../controllers/authorController");
const { validateAuthor } = require("../middleware/validate");
const { protect, adminOnly, staffOnly } = require("../middleware/auth");

router.post("/", protect, staffOnly, ...validateAuthor, createAuthor);
router.get("/", getAuthors);
router.get("/:id", getAuthor);
router.put("/:id", protect, staffOnly, ...validateAuthor, updateAuthor);
router.delete("/:id", protect, adminOnly, deleteAuthor);

module.exports = router;