const jwt = require("jsonwebtoken");

// ✅ FIX: Using JWT verification instead of raw secret
const protectAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Access Denied. Missing or invalid token." });
  }

  const token = authHeader.split(" ")[1];

  try {
      console.log("🔍 Auth Header:", authHeader);
      // Verify JWT
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'safebite_secure_jwt_key');
      console.log("✅ JWT Decoded:", decoded);
      
      if (decoded.role !== 'admin') {
          console.log("🚫 Role Mismatch:", decoded.role);
          return res.status(403).json({ message: "Forbidden. Admin role required." });
      }
      
      // Inject admin details to request
      req.admin = decoded;
      console.log("✅ Firewall Passed: req.admin set");
      next();
  } catch (error) {
      console.error("❌ JWT Verification Error:", error.message);
      return res.status(401).json({ message: "Session expired or invalid token." });
  }
};

// ✅ FIX: Export object format mein kiya
module.exports = { protectAdmin };