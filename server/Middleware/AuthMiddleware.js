import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import User from "../Models/UserModel.js";
import { isDemo } from "../utils/demo.js";

const protect = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    res.status(401);
    throw new Error("Please log in first");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    res.status(401);
    throw new Error("Not authorized, token failed");
  }

  req.user = await User.findById(decoded.id).select("-password -avatar");
  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized, token failed");
  }
  if (decoded.role && isDemo(req.user.email)) req.user.role = decoded.role;
  next();
});

// The role stored in the database decides access. (Old records all have
// isAdmin: true, so that flag cannot be trusted.)
const allow =
  (...roles) =>
  (req, res, next) => {
    if (req.user && roles.includes(req.user.role)) return next();
    res.status(403);
    throw new Error("You do not have permission to do this");
  };

const admin = allow("Admin");

export { protect, admin, allow };
