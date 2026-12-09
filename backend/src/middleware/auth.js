const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const { env } = require('../config/env');
const { sendError } = require('../utils/apiResponse');

async function requireAuth(req, res, next) {
  try {
    let token = req.cookies?.[env.cookieName];

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return sendError(res, 'Authentication required', 401);
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const admin = await Admin.findById(decoded.id).select('-password');

    if (!admin) {
      return sendError(res, 'Admin account no longer exists', 401);
    }

    req.admin = admin;
    next();
  } catch (err) {
    return sendError(res, 'Invalid or expired session', 401);
  }
}

module.exports = { requireAuth };
