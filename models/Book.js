const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  isbn: {
    type: String,
    unique: true,
  },
  authors: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
    },
  ],
  publishedYear: {
    type: Number,
  },
  // What the book is about, e.g. "Novels". The app lists the usual ones.
  category: {
    type: String,
    trim: true,
  },
  // A free, legal copy to read online (e.g. Project Gutenberg), if there is one
  readUrl: {
    type: String,
    trim: true,
  },
  // Who it is for
  audience: {
    type: String,
    enum: ["Children", "Teens", "College", "Adults"],
  },
  status: {
    type: String,
    enum: ["IN", "OUT"],
    default: "IN",
  },
  borrowedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Student",
    default: null,
  },
  issuedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "LibraryAttendant",
    default: null,
  },
  returnDate: {
    type: Date,
    default: null,
  },
}, { timestamps: true });

module.exports = mongoose.model("Book", bookSchema);