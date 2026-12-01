import bcrypt from "bcrypt";
import User from "../models/UserModel.js";
import AppError from "../utils/AppError.js";

export const ownerOnly = (req, res, next) => {
  if (req.userRole !== "owner")
    throw new AppError("Owner access required.", 403);
  next();
};

const accountFields = "_id username email role";
const activeOwner = (req) => ({
  _id: req.userId,
  role: "owner",
  blocked: { $ne: true },
  deleted: { $ne: true },
});

export const getAccount = async (req, res) => {
  const user = await User.findOne(activeOwner(req))
    .select(accountFields)
    .lean();
  if (!user) throw new AppError("Account unavailable.", 403);
  res.set("Cache-Control", "no-store").json({ user });
};

export const updateAccount = async (req, res) => {
  const { username, email, currentPassword } = req.body;
  if (
    Object.keys(req.body).some(
      (key) => !["username", "email", "currentPassword"].includes(key),
    )
  )
    throw new AppError("Unsupported account field.", 400);
  if (
    typeof username !== "string" ||
    username.trim().length < 2 ||
    username.trim().length > 50
  )
    throw new AppError("Name must be between 2 and 50 characters.", 400);
  if (
    typeof email !== "string" ||
    email.trim().length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  )
    throw new AppError("Please provide a valid email address.", 400);
  const owner = await User.findOne(activeOwner(req));
  if (!owner) throw new AppError("Account unavailable.", 403);
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail !== owner.email)
    await verifyPassword(owner, currentPassword);
  try {
    const user = await User.findOneAndUpdate(
      {
        ...activeOwner(req),
        password: owner.password,
        email: owner.email,
        username: owner.username,
      },
      { $set: { username: username.trim(), email: normalizedEmail } },
      { new: true, runValidators: true },
    )
      .select(accountFields)
      .lean();
    if (!user)
      throw new AppError("Account changed. Reload and try again.", 409);
    res
      .set("Cache-Control", "no-store")
      .json({ message: "Account updated successfully.", user });
  } catch (error) {
    if (error.code === 11000)
      throw new AppError("An account with this email already exists.", 409);
    throw error;
  }
};

async function verifyPassword(owner, password) {
  if (
    typeof password !== "string" ||
    !password ||
    Buffer.byteLength(password, "utf8") > 72
  )
    throw new AppError("Enter your current password.", 400);
  if (!(await owner.comparePassword(password)))
    throw new AppError("Current password is incorrect.", 400);
}

export const updatePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (
    Object.keys(req.body).some(
      (key) => !["currentPassword", "newPassword"].includes(key),
    )
  )
    throw new AppError("Unsupported password field.", 400);
  if (
    typeof newPassword !== "string" ||
    newPassword.length < 8 ||
    Buffer.byteLength(newPassword, "utf8") > 72
  )
    throw new AppError(
      "New password must contain at least 8 characters and at most 72 UTF-8 bytes.",
      400,
    );
  const owner = await User.findOne(activeOwner(req));
  if (!owner) throw new AppError("Account unavailable.", 403);
  await verifyPassword(owner, currentPassword);
  if (await owner.comparePassword(newPassword))
    throw new AppError("Choose a different password.", 400);
  // Query updates do not execute the model's pre-save password hook.
  const password = await bcrypt.hash(newPassword, 10);
  const result = await User.updateOne(
    { ...activeOwner(req), password: owner.password },
    { $set: { password } },
  );
  if (!result.matchedCount)
    throw new AppError("Account changed. Reload and try again.", 409);
  res
    .clearCookie("token", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    })
    .json({ message: "Password updated. Please log in again." });
};
