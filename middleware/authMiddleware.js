const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'] || req.headers['Authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No token provided',
        data: null
      });
    }

    const token = authHeader.split(' ')[1];

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(401).json({
          success: false,
          message: 'Invalid or expired token',
          data: null
        });
      }

      req.user = decoded;
      next();
    });
  } catch (error) {
    console.error('verifyToken error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during token verification',
      data: null
    });
  }
};

const verifyAdmin = (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin role required',
        data: null
      });
    }
    next();
  } catch (error) {
    console.error('verifyAdmin error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during admin verification',
      data: null
    });
  }
};

module.exports = {
  verifyToken,
  verifyAdmin
};
