const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const { env } = require('../config/env');
const { sendSuccess, sendError } = require('../utils/apiResponse');

function signToken(adminId) {
  return jwt.sign({ id: adminId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn
  });
}

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  };
}

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email: email.toLowerCase() }).select('+password');

    if (!admin) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return sendError(res, 'Invalid email or password', 401);
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const token = signToken(admin._id);
    res.cookie(env.cookieName, token, getCookieOptions());

    return sendSuccess(
      res,
      {
        token,
        admin: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          lastLoginAt: admin.lastLoginAt
        }
      },
      'Logged in successfully'
    );
  } catch (err) {
    next(err);
  }
};

exports.logout = async (req, res) => {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    path: '/'
  });
  return sendSuccess(res, null, 'Logged out successfully');
};

exports.getMe = async (req, res) => {
  return sendSuccess(
    res,
    {
      id: req.admin._id,
      name: req.admin.name,
      email: req.admin.email,
      role: req.admin.role,
      lastLoginAt: req.admin.lastLoginAt,
      createdAt: req.admin.createdAt
    },
    'Admin profile fetched'
  );
};

exports.updateProfile = async (req, res, next) => {
  try {
    const admin = await Admin.findByIdAndUpdate(
      req.admin._id,
      { name: req.body.name },
      { new: true, runValidators: true }
    );

    return sendSuccess(
      res,
      {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        lastLoginAt: admin.lastLoginAt
      },
      'Profile updated successfully'
    );
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const admin = await Admin.findById(req.admin._id).select('+password');

    if (!admin) {
      return sendError(res, 'Admin not found', 404);
    }

    const isMatch = await admin.comparePassword(currentPassword);
    if (!isMatch) {
      return sendError(res, 'Current password is incorrect', 400);
    }

    admin.password = newPassword;
    await admin.save();

    return sendSuccess(res, null, 'Password updated successfully');
  } catch (err) {
    next(err);
  }
};
