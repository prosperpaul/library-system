
const express = require("express");
const router = express.Router();
const { me, register, login, verifyLogin, resendLoginCode, forgotPassword, resetPassword } = require("../controllers/authController");
const { body, validationResult } = require("express-validator");
const rateLimit = require("express-rate-limit");
const { protect } = require("../middleware/auth");

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: { message: "Too many attempts, please try again after 15 minutes" },
});

// Entering a code gets its own allowance, so a typo does not use up sign-in attempts.
// Wrong guesses are also capped per code (see services/loginCodes.js).
const codeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { message: "Too many attempts, please try again after 15 minutes" },
});

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

router.get("/me", protect, me);

router.post("/register", authLimiter, [
  body("name").notEmpty().withMessage("Name is required"),
  body("email").isEmail().withMessage("Valid email is required"),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
], validate, register);

router.post("/login", authLimiter, [
  body("email").isEmail().withMessage("Valid email is required"),
  body("password").notEmpty().withMessage("Password is required"),
], validate, login);

router.post("/verify-login", codeLimiter, [
  body("challenge").notEmpty().withMessage("Start signing in again"),
  body("code").matches(/^\s*\d{6}\s*$/).withMessage("Enter the 6-digit code from the email"),
], validate, verifyLogin);

router.post("/resend-code", codeLimiter, [
  body("challenge").notEmpty().withMessage("Start signing in again"),
], validate, resendLoginCode);

router.post("/forgot-password", authLimiter, [
  body("email").isEmail().withMessage("Valid email is required"),
], validate, forgotPassword);

router.post("/reset-password", authLimiter, [
  body("token").notEmpty().withMessage("Token is required"),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
], validate, resetPassword);

module.exports = router;