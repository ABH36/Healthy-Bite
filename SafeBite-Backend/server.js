require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
// const mongoSanitize = require("express-mongo-sanitize");
// const xss = require("xss-clean");
const helmet = require("helmet");

const app = express();

// ========================
// SECURITY ARMOR MIDDLEWARES
// ========================
// ✅ FIX: Destructuring added here too
const { protectAdmin } = require("./middlewares/adminFirewall"); 
const backupRoutes = require("./routes/backupRoutes");

const ipLimiter = require("./middlewares/ipLimiter");
const autoBan = require("./middlewares/autoBan");
const auditLogger = require("./middlewares/auditLogger");

// ========================
// BASIC SETUP & SECURE CORS
// ========================
const allowedOrigins = [
  "http://localhost:5173", 
  "http://localhost:3000",
  "https://safebite.vercel.app", 
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS Policy'));
    }
  },
  credentials: true
}));
app.set('query parser', 'simple');
app.use(express.json());

// ========================
// GLOBAL FIREWALL & NETWORK SECURITY
// ========================
app.use(helmet()); 
app.use(ipLimiter); 
app.use(autoBan); 
app.use(auditLogger); 

// ========================
// ROUTES
// ========================
const productRoutes = require("./routes/productRoutes");
const userRoutes = require("./routes/userRoutes");
const reportRoutes = require("./routes/reportRoutes");
const adminRoutes = require("./routes/adminRoutes");
const contentRoutes = require("./routes/contentRoutes");
const alertRoutes = require("./routes/alertRoutes");
const reviewRoutes = require("./routes/reviewRoutes");

// ========================
// ROUTE MOUNTING
// ========================
app.use("/api/products", productRoutes);
app.use("/api/user", userRoutes);
app.use("/api/report", reportRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/reviews", reviewRoutes);

// ✅ FIX: Use 'protectAdmin' function here, not the whole object
app.use("/api/backup", protectAdmin, backupRoutes);

// ========================
// ROOT CHECK
// ========================
app.get("/", (req, res) => {
  res.send("🛡️ SafeBite Secure Backend Online");
});

// ========================
// DATABASE CONNECT
// ========================
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("🟢 MongoDB Connected"))
  .catch(err => console.error("Mongo Error:", err));

// ========================
// START SERVER
// ========================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 SafeBite Secure Server Running on ${PORT}`);
});