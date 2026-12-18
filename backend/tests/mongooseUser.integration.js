import mongoose from "mongoose";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import User from "../models/UserModel.js";

const uri = process.env.DATABASE_CONNECTION_STRING;
const expectedDb = "gardenia_development";

if (!uri || expectedDb === "YOUR_DEVELOPMENT_DATABASE_NAME") {
  throw new Error("Configure the development database first");
}

let user;

try {
  await mongoose.connect(uri, {
    autoIndex: false,
    autoCreate: false,
  });

  assert.equal(mongoose.connection.name, expectedDb);
  console.log("Development database verified");

  user = new User({
    username: "Integration Test",
    email: `test-${randomUUID()}@example.invalid`,
    password: "TemporaryTestPassword123",
    role: "staff",
  });

  await user.save();

  assert.notEqual(user.password, "TemporaryTestPassword123");
  console.log("PASS: Password hashing");

  assert.equal(await user.comparePassword("TemporaryTestPassword123"), true);
  console.log("PASS: Correct password comparison");

  assert.equal(await user.comparePassword("wrong-password"), false);
  console.log("PASS: Incorrect password rejection");

  const originalHash = user.password;

  user.username = "Updated Test User";
  await user.save();

  const updatedUser = await User.findById(user._id);

  assert.equal(updatedUser.password, originalHash);
  console.log("PASS: Unchanged password is not rehashed");

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      await User.updateOne(
        { _id: user._id },
        { $set: { username: "Committed" } },
        { session },
      );
    });

    const committed = await User.findById(user._id);
    assert.equal(committed.username, "Committed");

    console.log("PASS: Transaction commit");

    await assert.rejects(
      session.withTransaction(async () => {
        await User.updateOne(
          { _id: user._id },
          { $set: { username: "Rolled Back" } },
          { session },
        );

        throw new Error("Intentional rollback");
      }),
      /Intentional rollback/,
    );

    const afterRollback = await User.findById(user._id);
    assert.equal(afterRollback.username, "Committed");

    console.log("PASS: Transaction rollback");
  } finally {
    await session.endSession();
  }
} finally {
  try {
    if (user) {
      await User.deleteOne({ _id: user._id, email: user.email });
      console.log("Temporary test user removed");
    }
  } finally {
    await mongoose.disconnect();
  }
}
