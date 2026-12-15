const User = require("../models/User");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const codes = require("../services/loginCodes");
const { memberRecord } = require("../services/membership");

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// Register
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Never trust a role sent by the client. The very first account becomes
    // the admin (bootstrap); everyone else joins as a library member. The admin
    // makes members staff from the Accounts page (PATCH /users/:id/role).
    const isFirstUser = (await User.countDocuments()) === 0;

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: isFirstUser ? "admin" : "member",
    });

    // Their library card. If this fails it is made again on their first loan.
    if (user.role === "member") {
      await memberRecord(user).catch((error) => console.error("Library card not made:", error.message));
    }

    if (codes.enabled()) {
      try {
        return res.status(201).json(await codes.startCodeCheck(user));
      } catch (error) {
        console.error("Sign-in code not sent:", error.message);
        return res.status(503).json({ message: "Your account was created, but the code email did not send. Sign in again in a few minutes." });
      }
    }

    res.status(201).json(session(user));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// What the app keeps after signing in
const session = (user, extra = {}) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  token: generateToken(user._id),
  ...extra,
});

// Login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    if (codes.enabled() && !codes.isTrustedDevice(user, req.body.device)) {
      try {
        return res.status(200).json(await codes.startCodeCheck(user));
      } catch (error) {
        console.error("Sign-in code not sent:", error.message);
        return res.status(503).json({ message: "We could not send your sign-in code. Try again in a minute." });
      }
    }

    res.status(200).json(session(user));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Second step of signing in: the emailed code
const verifyLogin = async (req, res) => {
  try {
    const userId = codes.userFromChallenge(req.body.challenge);
    if (!userId) return res.status(400).json({ message: "This sign-in has timed out. Start again." });

    const { user, error } = await codes.checkCode(userId, req.body.code);
    if (error) return res.status(400).json({ message: error });

    res.status(200).json(session(user, req.body.remember ? { device: codes.trustDevice(user) } : {}));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const resendLoginCode = async (req, res) => {
  try {
    const userId = codes.userFromChallenge(req.body.challenge);
    const user = userId && (await User.findById(userId));
    if (!user) return res.status(400).json({ message: "This sign-in has timed out. Start again." });
    if (!codes.canResend(user)) {
      return res.status(429).json({ message: `Wait a minute before asking for another code.` });
    }
    res.status(200).json(await codes.startCodeCheck(user));
  } catch (error) {
    console.error("Sign-in code not sent:", error.message);
    res.status(503).json({ message: "We could not send a new code. Try again in a minute." });
  }
};

const crypto = require("crypto");
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const { sendPasswordResetEmail } = require("../services/emailService");

// Forgot password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(200).json({ message: "If this email exists, a reset link has been sent." });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = hashToken(resetToken); // store only the hash
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();

    try {
      await sendPasswordResetEmail(email, resetToken);
    } catch (error) {
      console.error("Reset email not sent:", error.message);
      return res.status(503).json({ message: "The email could not be sent right now. Try again later." });
    }

    res.status(200).json({ message: "If this email exists, a reset link has been sent." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Reset password
const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    const user = await User.findOne({
      resetPasswordToken: hashToken(token),
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    user.loginCodeHash = undefined; // a new password cancels any code in flight
    await user.save();

    res.status(200).json({ message: "Password reset successful" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// Who is signed in now: the app checks this so a changed role shows at once.
const me = (req, res) => {
  const { _id, name, email, role } = req.user;
  res.status(200).json({ _id, name, email, role });
};

module.exports = { me, register, login, verifyLogin, resendLoginCode, forgotPassword, resetPassword };