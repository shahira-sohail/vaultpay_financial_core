import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import User from "../models/User.js";
import env from "../config/environment.js";

const invalidCredentials = () => {
  const error = new Error("Invalid email or password");
  error.statusCode = 401;
  throw error;
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select("+passwordHash");

  // Use the same public error for missing users and incorrect passwords.
  if (!user || !user.isActive) {
    invalidCredentials();
  }

  const passwordMatches = await argon2.verify(
    user.passwordHash,
    password
  );

  if (!passwordMatches) {
    invalidCredentials();
  }

  const accessToken = jwt.sign(
    {
      tokenVersion: user.tokenVersion,
    },
    env.JWT_SECRET,
    {
      algorithm: "HS256",
      subject: user._id.toString(),
      jwtid: randomUUID(),
      expiresIn: env.JWT_EXPIRES_IN,
    }
  );

  return {
    accessToken,
    tokenType: "Bearer",
    expiresIn: env.JWT_EXPIRES_IN,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const getAuthenticatedUser = async (userId) => {
  return User.findById(userId);
};
