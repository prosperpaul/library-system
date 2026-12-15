const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    unique: true,
    required: true,
  },
  studentId: {
    type: String,
    unique: true,
    required: true,
  },
  department: {
    type: String,
  },
  // Set when the student is a member who signed up and borrows on their own.
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    unique: true,
    sparse: true,
  },
}, { timestamps: true });

module.exports = mongoose.model("Student", studentSchema);