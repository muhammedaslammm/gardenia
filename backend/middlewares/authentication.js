import mongoose from "mongoose";
import User from "../models/UserModel.js";
import { getVerified } from "../utils/jwt.js";

const authenticate = async (req, res, next) => {
  const token = req.cookies?.token;

  // 1. Check authentication cookie
  if (!token) {
    return res.status(401).json({
      message: "Authentication required. Please log in.",
    });
  }

  // 2. Verify JWT
  let payload;

  try {
    payload = getVerified(token);
  } catch (error) {
    const message =
      error.name === "TokenExpiredError"
        ? "Session expired. Please log in again."
        : "Invalid authentication token.";

    return res.status(401).json({ message });
  }

  // 3. Validate user ID from token
  if (
    typeof payload?.userId !== "string" ||
    !mongoose.isValidObjectId(payload.userId)
  ) {
    return res.status(401).json({
      message: "Invalid authentication token.",
    });
  }

  // 4. Verify that the user still exists
  const user = await User.findById(payload.userId)
    .select("_id role blocked deleted")
    .lean();

  if (!user) {
    return res.status(401).json({
      message: "User account not found. Please log in again.",
    });
  }

  // 5. Check deletion status
  if (user.deleted) {
    return res.status(403).json({
      message: "Your account is no longer available.",
    });
  }

  // 6. Check account status
  if (user.blocked) {
    return res.status(403).json({
      message: "Your account has been blocked.",
    });
  }

  // 7. Attach verified user information
  req.user = {
    id: user._id.toString(),
    role: user.role,
  };

  // Maintain compatibility with existing controllers
  req.userId = user._id.toString();
  req.userRole = user.role;

  next();
};

// Keeping the existing registration authorization temporarily.
// We'll revise this when implementing role-based authorization.
const validateUser = async (req, res, next) => {
  const { role } = req.body;
  const userRole = req.userRole;

  if (
    userRole === "staff" ||
    (userRole === "supervisor" && role !== "staff") ||
    (userRole === "owner" && !["supervisor", "staff"].includes(role))
  ) {
    return res.status(403).json({
      message: "You are not authorized to create this user.",
    });
  }

  next();
};

export { authenticate, validateUser };
