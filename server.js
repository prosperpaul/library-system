
const express = require("express");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const cors = require("cors");
const compression = require("compression");

dotenv.config();

if (!process.env.JWT_SECRET) {
  console.error("FATAL: JWT_SECRET is not set. Add it to your .env / Render environment.");
  process.exit(1);
}

connectDB();

const app = express();

// Render sits behind a proxy: without this, every request appears to come
// from the same IP and the login rate limiter blocks all users together.
app.set("trust proxy", 1);

// Allowed origins (frontend URLs)
const allowedOrigins = [
  "https://library-management-system-5.vercel.app", // hosted frontend
  process.env.FRONTEND_URL,
].filter(Boolean);

// Next.js picks the next free port when 3000 is taken, so any local port is fine.
const isLocal = (origin) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

// CORS setup
app.use(cors({
  origin: function(origin, callback){
    if(!origin) return callback(null, true); // allow mobile apps, curl
    if(!isLocal(origin) && allowedOrigins.indexOf(origin) === -1){
      const msg = `The CORS policy for this site does not allow access from the specified Origin.`;
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true,
  // Let browsers remember the preflight check, so each page load does not
  // pay for an extra round trip per request.
  maxAge: 86400,
}));

app.use(compression());
app.use(express.json());

// Routes
app.use("/auth", require("./routes/authRoutes"));
app.use("/authors", require("./routes/authorRoutes"));
app.use("/books", require("./routes/bookRoutes"));
app.use("/students", require("./routes/studentRoutes"));
app.use("/attendants", require("./routes/attendantRoutes"));
app.use("/users", require("./routes/userRoutes"));

// Health check
app.get("/", (req, res) => {
  res.send("Library System API is running...");
});


// Keep Render awake
// Render sets RENDER_EXTERNAL_URL itself, so this works without any setup.
// Free services sleep after 15 minutes without traffic; ping every 10.
const selfUrl = process.env.RENDER_EXTERNAL_URL || process.env.RENDER_URL;
if (selfUrl && selfUrl.startsWith("https://")) {
  const https = require("https");
  setInterval(() => {
    https
      .get(selfUrl, (res) => res.resume())
      .on("error", (err) => console.error("Keep-awake ping failed:", err.message));
  }, 10 * 60 * 1000);
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});