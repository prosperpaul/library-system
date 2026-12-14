// Email sign-in codes: after the right password, a 6-digit code is emailed
// and must be entered before a session is given out.
//
// Turned on by LOGIN_CODES=on, and only once email can be sent, so switching
// it on can never lock everyone out.
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { canSendEmail, sendLoginCodeEmail } = require("./emailService");

const CODE_MINUTES = 10;
const MAX_TRIES = 5;
const RESEND_SECONDS = 60;
const TRUST_DAYS = 30;

const enabled = () => process.env.LOGIN_CODES === "on" && canSendEmail();

// Separate secrets, so neither of these can ever pass as a session token.
const secret = (purpose) => `${process.env.JWT_SECRET}:${purpose}`;
const hashCode = (userId, code) =>
  crypto.createHmac("sha256", secret("code")).update(`${userId}:${code}`).digest("hex");
// Changes whenever the password does, which cancels "trust this device".
const passwordStamp = (user) => crypto.createHash("sha256").update(user.password).digest("hex").slice(0, 16);

function maskEmail(email) {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 2)}${"•".repeat(Math.max(1, Math.min(name.length - 2, 6)))}@${domain}`;
}

/** Makes a fresh code, emails it, and returns what the app needs to ask for it. */
async function startCodeCheck(user) {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await User.updateOne({ _id: user._id }, {
    loginCodeHash: hashCode(user._id, code),
    loginCodeExpires: new Date(Date.now() + CODE_MINUTES * 60_000),
    loginCodeTries: 0,
    loginCodeSentAt: new Date(),
  });
  await sendLoginCodeEmail(user.email, code);
  return {
    verify: true,
    email: maskEmail(user.email),
    challenge: jwt.sign({ uid: String(user._id) }, secret("challenge"), { expiresIn: `${CODE_MINUTES + 5}m` }),
  };
}

const userFromChallenge = (challenge) => {
  try {
    return jwt.verify(String(challenge || ""), secret("challenge")).uid;
  } catch {
    return null;
  }
};

/** Null when the code is right, otherwise a message to show. */
async function checkCode(userId, code) {
  // Count the try first, in one step, so parallel guesses cannot slip past the limit.
  const user = await User.findOneAndUpdate(
    { _id: userId, loginCodeExpires: { $gt: new Date() }, loginCodeTries: { $lt: MAX_TRIES } },
    { $inc: { loginCodeTries: 1 } },
    { new: true },
  );
  // Expired, already used, or locked after too many wrong tries
  if (!user?.loginCodeHash) return { error: "This code no longer works. Ask for a new one." };

  const given = Buffer.from(hashCode(user._id, String(code || "").replace(/\D/g, "")));
  const wanted = Buffer.from(user.loginCodeHash);
  if (!crypto.timingSafeEqual(given, wanted)) {
    const left = MAX_TRIES - user.loginCodeTries;
    return { error: left > 0 ? `That code is not right. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many wrong codes. Ask for a new one." };
  }
  await User.updateOne({ _id: user._id }, { $unset: { loginCodeHash: 1, loginCodeExpires: 1, loginCodeTries: 1 } });
  return { user };
}

const canResend = (user) =>
  !user.loginCodeSentAt || Date.now() - user.loginCodeSentAt.getTime() > RESEND_SECONDS * 1000;

const trustDevice = (user) =>
  jwt.sign({ uid: String(user._id), pw: passwordStamp(user) }, secret("device"), { expiresIn: `${TRUST_DAYS}d` });

function isTrustedDevice(user, token) {
  try {
    const data = jwt.verify(String(token || ""), secret("device"));
    return data.uid === String(user._id) && data.pw === passwordStamp(user);
  } catch {
    return false;
  }
}

module.exports = { enabled, startCodeCheck, userFromChallenge, checkCode, canResend, trustDevice, isTrustedDevice, RESEND_SECONDS };
