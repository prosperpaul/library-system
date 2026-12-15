const User = require("../models/User");
const Student = require("../models/Student");
const { memberRecord } = require("../services/membership");

const ROLES = ["member", "attendant", "admin"];

// Every account, newest first, for the admin's Accounts page.
const getUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("name email role createdAt")
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Make a member staff, or staff a member again.
const setRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!ROLES.includes(role)) {
      return res.status(400).json({ message: `Role must be one of: ${ROLES.join(", ")}` });
    }
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: "You cannot change your own role." });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true })
      .select("name email role createdAt");
    if (!user) return res.status(404).json({ message: "Account not found" });

    // A member needs a library card to borrow.
    if (role === "member" && !(await Student.exists({ user: user._id }))) {
      await memberRecord(user).catch((error) => console.error("Library card not made:", error.message));
    }
    res.status(200).json(user);
  } catch (error) {
    if (error.name === "CastError") return res.status(404).json({ message: "Account not found" });
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getUsers, setRole };
