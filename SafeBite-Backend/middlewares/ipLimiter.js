const rateLimit = require("express-rate-limit");

module.exports = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 100, // Reduced from 300 to 100 for better DDoS protection
  standardHeaders: true, 
  legacyHeaders: false,
  message: {
      success: false,
      message: "🚨 Anti-DDoS Triggered: Too many requests from this IP. Please try again after 10 minutes."
  }
});
