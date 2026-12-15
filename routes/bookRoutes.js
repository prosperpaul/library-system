const express = require("express");
const router = express.Router();
const {
  createBook,
  getBooks,
  getBook,
  updateBook,
  deleteBook,
  borrowBook,
  returnBook,
  getOverdueBooks,
  borrowSelf,
  returnSelf,
  myLoans,
} = require("../controllers/bookController");
const { validateBook, validateBorrow } = require("../middleware/validate");
const { protect, adminOnly, staffOnly } = require("../middleware/auth");

router.post("/", protect, staffOnly, ...validateBook, createBook);
// Book records say who borrowed them, so reading them needs a login.
// Members get them without borrower names (see forViewer).
router.get("/", protect, getBooks);
router.get("/overdue", protect, staffOnly, getOverdueBooks);
router.get("/mine", protect, myLoans);
router.get("/:id", protect, getBook);
router.put("/:id", protect, staffOnly, updateBook);
router.delete("/:id", protect, adminOnly, deleteBook);
// Staff lend to anyone; members borrow and return for themselves.
router.post("/:id/borrow", protect, staffOnly, ...validateBorrow, borrowBook);
router.post("/:id/return", protect, staffOnly, returnBook);
router.post("/:id/borrow-self", protect, borrowSelf);
router.post("/:id/return-self", protect, returnSelf);

module.exports = router;
