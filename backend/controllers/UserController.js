import User from "../models/UserModel.js";
import { getToken } from "../utils/jwt.js";
import nodemailer from "nodemailer";
import mongoose from "mongoose";

export const myDetails = async (req, res) => {
  try {
    let user = await User.findById(req.userId).select(
      "-password -createdAt -updatedAt -__v",
    );
    return res.status(200).json({ user });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const userRegistration = async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    // Validate required fields
    if (
      typeof username !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof role !== "string"
    ) {
      return res.status(400).json({
        message: "All fields are required.",
      });
    }

    // Normalize input
    const normalizedUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedRole = role.trim().toLowerCase();

    // Validate username
    if (normalizedUsername.length < 2 || normalizedUsername.length > 50) {
      return res.status(400).json({
        message: "Username must be between 2 and 50 characters.",
      });
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address.",
      });
    }

    // Validate password
    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({
        message: "Password must be between 8 and 72 characters.",
      });
    }

    // Validate role
    if (!["supervisor", "staff"].includes(normalizedRole)) {
      return res.status(400).json({
        message: "Invalid user role.",
      });
    }

    // Check for existing email
    const existingUser = await User.exists({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    // Create user using only approved fields
    await User.create({
      username: normalizedUsername,
      email: normalizedEmail,
      password,
      role: normalizedRole,
    });

    return res.status(201).json({
      message: "User created successfully.",
    });
  } catch (error) {
    // Handle duplicate-key errors (including concurrent requests)
    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account with this information already exists.",
      });
    }

    // Handle Mongoose validation errors
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Invalid user information.",
      });
    }

    console.error("User registration failed:", error);

    return res.status(500).json({
      message: "Unable to create user. Please try again.",
    });
  }
};

export const userLogin = async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    // Validate input
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    // Normalize email, but never trim or modify passwords
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    // Check credentials
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    // Reject deleted accounts
    if (user.deleted) {
      return res.status(403).json({
        message: "Your account is no longer available.",
      });
    }

    // Reject blocked accounts
    if (user.blocked) {
      return res.status(403).json({
        message:
          "Your account has been blocked. Please contact the administrator.",
      });
    }

    // Generate authentication token
    const token = getToken(user._id.toString());

    return res
      .cookie("token", token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      })
      .status(200)
      .json({
        message: "Login successful.",
        user: {
          username: user.username,
          email: user.email,
          role: user.role,
          blocked: user.blocked,
        },
      });
  } catch (error) {
    console.error("User login failed:", error);

    return res.status(500).json({
      message: "Unable to process login. Please try again.",
    });
  }
};

export const getUsers = async (req, res) => {
  try {
    let manageableRoles = [];

    if (req.userRole === "owner") {
      manageableRoles = ["supervisor", "staff"];
    } else if (req.userRole === "supervisor") {
      manageableRoles = ["staff"];
    } else {
      return res.status(403).json({
        message: "You are not authorized to view user management.",
      });
    }

    const users = await User.find({
      role: { $in: manageableRoles },
      deleted: { $ne: true },
    })
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ users });
  } catch (error) {
    console.error("Failed to get users:", error);

    return res.status(500).json({
      message: "Unable to retrieve users. Please try again.",
    });
  }
};

export const handleBlock = async (req, res) => {
  try {
    const { id } = req.params;
    const { blocked } = req.body ?? {};

    // Validate target ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid user ID.",
      });
    }

    // Validate requested status
    if (typeof blocked !== "boolean") {
      return res.status(400).json({
        message: "A valid blocked status is required.",
      });
    }

    // Prevent users from blocking themselves
    if (id === req.userId) {
      return res.status(403).json({
        message: "You cannot block or unblock your own account.",
      });
    }

    const targetUser = await User.findById(id);

    if (!targetUser) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    if (targetUser.deleted) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    // Check management permissions using the actual target role
    const canManage =
      (req.userRole === "owner" &&
        ["supervisor", "staff"].includes(targetUser.role)) ||
      (req.userRole === "supervisor" && targetUser.role === "staff");

    if (!canManage) {
      return res.status(403).json({
        message: "You are not authorized to manage this user.",
      });
    }

    targetUser.blocked = blocked;
    await targetUser.save();

    return res.status(200).json({
      message: blocked
        ? "User blocked successfully."
        : "User unblocked successfully.",
    });
  } catch (error) {
    console.error("Failed to update user block status:", error);

    return res.status(500).json({
      message: "Unable to update user status. Please try again.",
    });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate target ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid user ID.",
      });
    }

    // Prevent self-deletion
    if (id === req.userId) {
      return res.status(403).json({
        message: "You cannot delete your own account.",
      });
    }

    const targetUser = await User.findById(id);

    if (!targetUser) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    // Check permissions using the actual target role
    const canManage =
      (req.userRole === "owner" &&
        ["supervisor", "staff"].includes(targetUser.role)) ||
      (req.userRole === "supervisor" && targetUser.role === "staff");

    if (!canManage) {
      return res.status(403).json({
        message: "You are not authorized to delete this user.",
      });
    }

    targetUser.deleted = true;
    await targetUser.save();

    return res.status(200).json({
      message: "User deleted successfully.",
    });
  } catch (error) {
    console.error("Failed to delete user:", error);

    return res.status(500).json({
      message: "Unable to delete user. Please try again.",
    });
  }
};

export const userLogout = (req, res) => {
  res
    .clearCookie("token", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    })
    .status(200)
    .json({ message: "user logged out" });
};

// client enquiry
export const clientEnquiry = async (req, res) => {
  console.log("user enquiry:", req.body);
  const { client_name, client_email, phone_number } = req.body;

  let EMAIL_ID = process.env.EMAIL_ID;
  let APP_PASSWORD = process.env.APP_PASSWORD;

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: EMAIL_ID,
        pass: APP_PASSWORD,
      },
    });
    await transporter.sendMail({
      from: `"${client_name}" <${EMAIL_ID}>`,
      replyTo: client_email,
      to: EMAIL_ID,
      subject: `New Enquiry from ${client_name}.`,
      html: `
      <div style="max-width:600px; margin:auto; font-family: Arial, sans-serif; border:1px solid #e0e0e0; border-radius:8px; overflow:hidden; background:#ffffff;">
  <div style="width:100%; height:.4rem; background-color:green;"></div>
  
  <!-- Header -->
  <div style="padding:1rem">
    
    <div style="">
      <div style="margin-bottom:10px; text-transform:capitalize; font-weight:bold">Gardenia Convention Center Enquiry</div>
    <div style="margin-bottom:5px;">Client Name: ${client_name}</div>
    <div style="margin-bottom:5px;">Client Email: ${client_email}</div>
    <div style="margin-bottom:5px;">Phone Number: ${phone_number}</div>
  </div>
  
  
  <!-- Footer -->
  <p style="margin-top:50px; font-size:12px; color:#777; text-align:center;">
    This enquiry was submitted via your website contact form.
  </p>
  </div>
  
</div>
      `,
    });
    res.status(200).json({ message: "email successfully send" });
  } catch (error) {
    console.log("error", error.message);
    res.status(500).json({ message: error.message });
  }
};
