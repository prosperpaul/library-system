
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
  "http://localhost:3000",                  // local frontend
  "http://localhost:3001",                  // local frontend (alt port)
  "https://library-management-system-5.vercel.app", // hosted frontend
  process.env.FRONTEND_URL,
].filter(Boolean);

// CORS setup
app.use(cors({
  origin: function(origin, callback){
    if(!origin) return callback(null, true); // allow mobile apps, curl
    if(allowedOrigins.indexOf(origin) === -1){
      const msg = `The CORS policy for this site does not allow access from the specified Origin.`;
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true
}));

app.use(compression());
app.use(express.json());

// Routes
app.use("/auth", require("./routes/authRoutes"));
app.use("/authors", require("./routes/authorRoutes"));
app.use("/books", require("./routes/bookRoutes"));
app.use("/students", require("./routes/studentRoutes"));
app.use("/attendants", require("./routes/attendantRoutes"));

// Health check
app.get("/", (req, res) => {
  res.send("Library System API is running...");
});


// Keep Render awake
if (process.env.RENDER_URL) {
  const https = require("https");
  setInterval(() => {
    https.get(process.env.RENDER_URL);
  }, 840000);
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});