const jwt = require("jsonwebtoken");
const User = require("../models/User");

const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

exports.httpError = httpError;
exports.asyncH = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

exports.protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer "))
      throw httpError(401, "Please log in to continue");
    const { id } = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    const user = await User.findById(id);
    if (!user) throw httpError(401, "Account no longer exists");
    if (!user.isActive)
      throw httpError(403, "This account has been deactivated");
    req.user = user;
    next();
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      return next(httpError(401, "Session expired, please log in again"));
    }
    next(err);
  }
};

exports.adminOnly = (req, res, next) =>
  req.user && req.user.role === "admin"
    ? next()
    : next(httpError(403, "Admin access only"));
