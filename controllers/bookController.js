const Book = require("../models/Book");
const Student = require("../models/Student");
const LibraryAttendant = require("../models/LibraryAttendant");
const { MAX_LOANS, LOAN_DAYS, memberRecord, findMemberRecord } = require("../services/membership");

const isStaff = (user) => user.role === "admin" || user.role === "attendant";

// Members see whether a book is out, but not who has it: only that it is theirs.
async function forViewer(req, books) {
  if (isStaff(req.user)) return books;
  const me = await findMemberRecord(req.user).select("_id").lean();
  const myId = me && String(me._id);
  return books.map(({ borrowedBy, issuedBy, ...book }) => {
    const owner = borrowedBy && String(borrowedBy._id || borrowedBy);
    return { ...book, borrowedBy: null, mine: Boolean(myId && owner === myId) };
  });
}

// Create book
const createBook = async (req, res) => {
  try {
    const book = await Book.create(req.body);
    res.status(201).json(book);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Get all books with pagination and search
const getBooks = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
    const skip = (page - 1) * limit;

    // Escape regex special characters so search text is matched literally
    const search = String(req.query.search || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const query = search
      ? { title: { $regex: search, $options: "i" } }
      : {};

    // Run the page query and the count at the same time
    const [books, total] = await Promise.all([
      Book.find(query)
        .populate("authors")
        .populate("borrowedBy", "name studentId")
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Book.countDocuments(query),
    ]);

    res.status(200).json({
      total,
      page,
      totalPages: Math.ceil(total / limit),
      books: await forViewer(req, books),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single book
const getBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id)
      .populate("authors")
      .populate("borrowedBy")
      .populate("issuedBy")
      .lean();

    if (!book) return res.status(404).json({ message: "Book not found" });

    const [shown] = await forViewer(req, [book]);
    res.status(200).json(shown);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update book
const updateBook = async (req, res) => {
  try {
    const book = await Book.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!book) return res.status(404).json({ message: "Book not found" });
    res.status(200).json(book);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete book
const deleteBook = async (req, res) => {
  try {
    const book = await Book.findByIdAndDelete(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found" });
    res.status(200).json({ message: "Book deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Borrow book
const borrowBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found" });

    if (book.status === "OUT") {
      return res.status(400).json({ message: "Book is already borrowed" });
    }

    const { studentId, attendantId, returnDate } = req.body;

    const [student, attendant] = await Promise.all([
      Student.exists({ _id: studentId }),
      LibraryAttendant.exists({ _id: attendantId }),
    ]);
    if (!student) return res.status(404).json({ message: "Student not found" });
    if (!attendant) return res.status(404).json({ message: "Attendant not found" });

    book.status = "OUT";
    book.borrowedBy = studentId;
    book.issuedBy = attendantId;
    book.returnDate = returnDate;

    await book.save();
    res.status(200).json({ message: "Book borrowed successfully", book });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Return book
const returnBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found" });

    if (book.status === "IN") {
      return res.status(400).json({ message: "Book is already returned" });
    }

    book.status = "IN";
    book.borrowedBy = null;
    book.issuedBy = null;
    book.returnDate = null;

    await book.save();
    res.status(200).json({ message: "Book returned successfully", book });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// A member borrows a book for themselves, within the library's limits.
const borrowSelf = async (req, res) => {
  try {
    const student = await memberRecord(req.user);
    // Due dates are whole days (midnight UTC), as when staff pick one.
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const [onLoan, late] = await Promise.all([
      Book.countDocuments({ status: "OUT", borrowedBy: student._id }),
      Book.exists({ status: "OUT", borrowedBy: student._id, returnDate: { $lt: today } }),
    ]);
    if (late) {
      return res.status(403).json({ message: "You have an overdue book. Return it before borrowing another." });
    }
    if (onLoan >= MAX_LOANS) {
      return res.status(403).json({ message: `You can have ${MAX_LOANS} books at a time. Return one to borrow this.` });
    }

    const returnDate = new Date(today.getTime() + LOAN_DAYS * 24 * 60 * 60 * 1000);
    // Only an IN book changes, so two people can never borrow the same copy.
    const book = await Book.findOneAndUpdate(
      { _id: req.params.id, status: "IN" },
      { $set: { status: "OUT", borrowedBy: student._id, issuedBy: null, returnDate } },
      { new: true },
    ).populate("authors").lean();

    if (!book) {
      const exists = await Book.exists({ _id: req.params.id });
      if (!exists) return res.status(404).json({ message: "Book not found" });
      return res.status(409).json({ message: "Someone has just borrowed this book." });
    }
    const [shown] = await forViewer(req, [book]);
    res.status(200).json({ message: "Book borrowed successfully", book: shown });
  } catch (error) {
    if (error.name === "CastError") return res.status(404).json({ message: "Book not found" });
    res.status(500).json({ message: error.message });
  }
};

// A member returns one of their own books.
const returnSelf = async (req, res) => {
  try {
    const student = await findMemberRecord(req.user).select("_id").lean();
    const book = student && await Book.findOneAndUpdate(
      { _id: req.params.id, status: "OUT", borrowedBy: student._id },
      { $set: { status: "IN", borrowedBy: null, issuedBy: null, returnDate: null } },
      { new: true },
    ).populate("authors").lean();
    if (!book) return res.status(404).json({ message: "You do not have this book on loan." });
    res.status(200).json({ message: "Book returned successfully", book: { ...book, mine: false } });
  } catch (error) {
    if (error.name === "CastError") return res.status(404).json({ message: "Book not found" });
    res.status(500).json({ message: error.message });
  }
};

// The signed-in person's loans and the limits that apply to them.
const myLoans = async (req, res) => {
  try {
    const student = await findMemberRecord(req.user).lean();
    const books = student
      ? await Book.find({ status: "OUT", borrowedBy: student._id }).populate("authors").sort({ returnDate: 1 }).lean()
      : [];
    res.status(200).json({
      card: student ? student.studentId : null,
      maxLoans: MAX_LOANS,
      loanDays: LOAN_DAYS,
      books: books.map(({ borrowedBy, issuedBy, ...b }) => ({ ...b, borrowedBy: null, mine: true })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get overdue books
const getOverdueBooks = async (req, res) => {
  try {
    const today = new Date();
    const overdueBooks = await Book.find({
      status: "OUT",
      returnDate: { $lt: today },
    })
      .populate("authors")
      .populate("borrowedBy")
      .populate("issuedBy")
      .lean();

    res.status(200).json(overdueBooks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { 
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
};