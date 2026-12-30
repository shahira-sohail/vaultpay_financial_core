import mongoose from "mongoose";
import argon2 from "argon2";
import env from "../src/config/environment.js";
import User from "../src/models/User.js";

const provisionAdmin = async () => {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD must be configured temporarily in backend/.env"
    );
  }

  if (name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Invalid admin name or email.");
  }

  if (password.length < 12 || password.length > 128) {
    throw new Error("Admin password must be between 12 and 128 characters.");
  }

  await mongoose.connect(env.MONGODB_URI);

  const existingAdmin = await User.findOne({ email });

  if (existingAdmin) {
    throw new Error("An account with this email already exists.");
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  await User.create({
    name,
    email,
    passwordHash,
    role: "ADMIN",
    isActive: true,
  });

  console.log("Admin account created successfully.");
  console.log(`Admin email: ${email}`);
};

try {
  await provisionAdmin();
} catch (error) {
  console.error("Admin provisioning failed:", error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
