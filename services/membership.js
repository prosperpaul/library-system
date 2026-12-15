// Open-library membership: every member account has a Student record, which is
// what loans point at. It is made (or linked by email) the first time it is needed.
const crypto = require("crypto");
const Student = require("../models/Student");

const MAX_LOANS = Math.max(parseInt(process.env.MAX_LOANS, 10) || 3, 1);
const LOAN_DAYS = Math.max(parseInt(process.env.LOAN_DAYS, 10) || 14, 1);

const escape = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const newMemberId = () => "M-" + crypto.randomBytes(4).toString("hex").toUpperCase().slice(0, 6);

/** The Student record behind a user's loans, without creating one. */
const findMemberRecord = (user) => Student.findOne({ user: user._id });

/** The Student record behind a user's loans, created or linked if missing. */
async function memberRecord(user) {
  const linked = await findMemberRecord(user);
  if (linked) return linked;

  // A student staff registered earlier with the same email becomes this member.
  const byEmail = await Student.findOneAndUpdate(
    { email: { $regex: `^${escape(user.email)}$`, $options: "i" }, user: { $exists: false } },
    { $set: { user: user._id } },
    { new: true },
  );
  if (byEmail) return byEmail;

  for (let i = 0; i < 5; i++) {
    try {
      return await Student.create({ name: user.name, email: user.email, studentId: newMemberId(), user: user._id });
    } catch (error) {
      if (error.code !== 11000) throw error;
      // Another request linked or created it first, or the ID was taken: look again.
      const now = await findMemberRecord(user);
      if (now) return now;
    }
  }
  throw new Error("Could not set up the library card. Try again.");
}

module.exports = { MAX_LOANS, LOAN_DAYS, memberRecord, findMemberRecord };
