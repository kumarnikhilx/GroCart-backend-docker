import asyncHandler from "express-async-handler";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import CustomError from "../utils/CustomError.js";
import { JWT_SECRET } from "../config/index.js";

function extractTokenFromRequest(req) {
  // 1) Authorization header: Bearer <token>
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (authHeader && typeof authHeader === "string") {
    const parts = authHeader.split(" ");
    if (parts.length === 2 && /^Bearer$/i.test(parts[0])) {
      return parts[1];
    }
  }

  // 2) custom header 'token'
  if (req.headers.token) return req.headers.token;

  // 3) cookie 'token'
  if (req.cookies && req.cookies.token) return req.cookies.token;

  return null;
}

export const authenticate = asyncHandler(async (req, res, next) => {
  const token = extractTokenFromRequest(req);

  if (!token) {
    return next(new CustomError(401, "Not authenticated: token missing"));
  }

  let decodedToken;
  try {
    decodedToken = jwt.verify(token, JWT_SECRET);
  } catch (err) {
    console.error("JWT verify error:", err.message);
    return next(new CustomError(401, "Invalid or expired token"));
  }

  if (decodedToken.id === "seller_env_account") {
    req.user = {
      _id: "seller_env_account",
      role: "seller",
      email: process.env.SELLER_EMAIL,
      name: "Admin Seller",
    };
    return next();
  }

  const user = await User.findById(decodedToken.id).select("-password");
  if (!user) {
    return next(new CustomError(401, "User not found"));
  }

  req.user = user;
  next();
});

export const softAuthenticate = asyncHandler(async (req, res, next) => {
  const token = extractTokenFromRequest(req);

  if (!token) {
    req.user = null;
    return next();
  }

  let decodedToken;
  try {
    decodedToken = jwt.verify(token, JWT_SECRET);
  } catch (err) {
    console.error("softAuthenticate JWT verify error:", err.message);
    req.user = null;
    return next();
  }

  if (decodedToken.id === "seller_env_account") {
    req.user = {
      _id: "seller_env_account",
      role: "seller",
      email: process.env.SELLER_EMAIL,
      name: "Admin Seller",
    };
    return next();
  }

  const user = await User.findById(decodedToken.id).select("-password");
  req.user = user || null;
  next();
});

export const authorize = asyncHandler(async (req, res, next) => {
  if (!req.user) {
    return next(new CustomError(401, "Not authenticated"));
  }

  if (req.user.role !== "seller") {
    return next(new CustomError(403, "Forbidden: seller only"));
  }

  next();
});
