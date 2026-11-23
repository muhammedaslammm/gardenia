import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/UserModel.js";

const createOwner = async () => {
  try {
    const {
      OWNER_USERNAME,
      OWNER_SAMPLE_EMAIL,
      OWNER_PASSWORD,
      DATABASE_CONNECTION_STRING,
    } = process.env;

    if (
      !OWNER_USERNAME ||
      !OWNER_SAMPLE_EMAIL ||
      !OWNER_PASSWORD ||
      !DATABASE_CONNECTION_STRING
    ) {
      throw new Error("Required environment variables are missing.");
    }

    if (OWNER_PASSWORD.length < 8) {
      throw new Error("Password must contain at least 8 characters.");
    }

    await mongoose.connect(DATABASE_CONNECTION_STRING);

    const existingUser = await User.exists({});

    if (existingUser) {
      throw new Error(
        "A user already exists. Initial owner creation is only allowed on an empty database.",
      );
    }

    await User.create({
      username: OWNER_USERNAME,
      email: OWNER_SAMPLE_EMAIL.toLowerCase().trim(),
      password: OWNER_PASSWORD,
      role: "owner",
    });

    console.log("Initial owner account created successfully.");
  } catch (error) {
    console.error("Owner creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createOwner();
