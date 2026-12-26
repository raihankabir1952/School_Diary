
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth.js";

// Verify Login Session
export const verifyAuth = async (req, res, next) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login first.",
      });
    }

    req.user = session.user;

    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Authentication failed.",
    });
  }
};

// Check User Role
export const allowRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user?.userRole)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
    }

    next();
  };
};
