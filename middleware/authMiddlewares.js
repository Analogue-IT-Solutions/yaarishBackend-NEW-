const jwt = require('jsonwebtoken');

// Authentication middleware
const auth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({
      status: 'fail',
      message: 'Authorization header mismatch!',
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    const user = jwt.verify(token, process.env.JWT_SECRET); 
    req.userId = user; 
    next(); 
  } catch (error) {
    return res.status(401).json({
      status: 'fail',
      message: 'Unauthorized!',
    });
  }
};

module.exports = auth;
