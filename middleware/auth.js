const jwt = require('jsonwebtoken');
const { executeQuery } = require('../database/connection');

// Verify JWT token
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if user still exists and is active
    const result = await executeQuery(
      'SELECT id, email, role, is_active FROM users WHERE id = :id',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'User not found' });
    }

    const user = result.rows[0];
    if (!user.IS_ACTIVE) {
      return res.status(401).json({ message: 'User account is deactivated' });
    }

    req.user = {
      id: user.ID,
      email: user.EMAIL,
      role: user.ROLE
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' });
    } else if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Invalid token' });
    }
    return res.status(500).json({ message: 'Token verification failed' });
  }
};

// Check if user is admin
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

// Check if user is admin or accessing their own data
const requireAdminOrOwner = (req, res, next) => {
  const userId = parseInt(req.params.userId || req.params.id);
  
  if (req.user.role === 'admin' || req.user.id === userId) {
    next();
  } else {
    return res.status(403).json({ message: 'Access denied' });
  }
};

module.exports = {
  authenticateToken,
  requireAdmin,
  requireAdminOrOwner
};

