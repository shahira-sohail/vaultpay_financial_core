import mongoose from "mongoose";
import argon2 from "argon2";
import env from "../src/config/environment.js";
import User from "../src/models/User.js";

const provisionClient = async () => {
  const name = process.env.CLIENT_NAME?.trim();
  const email = process.env.CLIENT_EMAIL?.trim().toLowerCase();
  const password = process.env.CLIENT_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "CLIENT_NAME, CLIENT_EMAIL and CLIENT_PASSWORD must be configured temporarily."
    );
  }

  if (
    name.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("Invalid client name or email.");
  }

  if (password.length < 12 || password.length > 128) {
    throw new Error("Client password must be between 12 and 128 characters.");
  }

  await mongoose.connect(env.MONGODB_URI);

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new Error("An account with this email already exists.");
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  await User.create({
    name,
    email,
    passwordHash,
    role: "CLIENT",
    isActive: true,
  });

  console.log("Client account created successfully.");
  console.log(`Client email: ${email}`);
};

try {
  await provisionClient();
} catch (error) {
  console.error("Client provisioning failed:", error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}