const jwt = require('jsonwebtoken');
const User = require('../Models/userModel');

// Authentication middleware
const auth = async (req, res, next) => {
  try {
      const authHeader = req.headers.authorization;

      // console.log(authHeader);
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
          return res.status(400).json({ message: "Bearer token required" });
      }

      const token = authHeader.split(' ')[1];

      if (!token) {
          return res.status(400).json({ message: "Token not found" });
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (!decoded) {
          return res.status(403).json({ message: "Invalid Token" });
      }

      const decodedId = decoded.id;

      // Find the user by decoded ID
      const userExists = await User.findById(decodedId);
      if (!userExists) {
          return res.status(401).json({ message: "User not found" });
      }

      // Save user information in session for further use
      req.session.user = userExists;

      // Proceed to the next middleware
      next();
  } catch (error) {
      // Handle any unexpected errors
      console.error("Authentication error:", error.message);
      return res.status(500).json({ message: "Invalid Token" });
  }
}


module.exports = auth;
