const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ["admin", "attendant"],
    default: "attendant",
  },
  resetPasswordToken: {
    type: String,
    default: null,
  },
  resetPasswordExpires: {
    type: Date,
    default: null,
  },
  // Email sign-in code (see services/loginCodes.js). Only a hash is kept.
  loginCodeHash: String,
  loginCodeExpires: Date,
  loginCodeTries: Number,
  loginCodeSentAt: Date,
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);