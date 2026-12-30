import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import request from "supertest";
import argon2 from "argon2";
import User from "../src/models/User.js";
import app from "../src/app.js";
import jwt from "jsonwebtoken";
import env from "../src/config/environment.js";

vi.mock("../src/models/User.js", () => ({
  default: {
    findOne: vi.fn(),
    findById: vi.fn(),
  },
}));

const adminUser = {
  _id: "64b000000000000000000001",
  name: "Test Admin",
  email: "admin@example.com",
  role: "ADMIN",
  isActive: true,
  tokenVersion: 0,
  passwordHash: "",
};

const testPassword = "ValidPassword123!";

describe("Authentication API", () => {
  beforeAll(async () => {
    adminUser.passwordHash = await argon2.hash(testPassword, {
      type: argon2.argon2id,
    });
  });

  beforeEach(() => {
    vi.clearAllMocks();

    User.findOne.mockReturnValue({
      select: vi.fn().mockResolvedValue(adminUser),
    });

    User.findById.mockResolvedValue(adminUser);
  });

  describe("POST /api/auth/login", () => {
    it("should login with valid credentials", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: adminUser.email,
          password: testPassword,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.accessToken).toBeDefined();
      expect(response.body.data.tokenType).toBe("Bearer");
      expect(response.body.data.user.email).toBe(adminUser.email);
      expect(response.body.data.user.passwordHash).toBeUndefined();
    });

    it("should reject an incorrect password", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: adminUser.email,
          password: "WrongPassword123!",
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("should reject an email that does not exist", async () => {
      User.findOne.mockReturnValue({
        select: vi.fn().mockResolvedValue(null),
      });

      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "unknown@example.com",
          password: testPassword,
        });

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Invalid email or password");
    });

    it("should reject inactive accounts", async () => {
      User.findOne.mockReturnValue({
        select: vi.fn().mockResolvedValue({
          ...adminUser,
          isActive: false,
        }),
      });

      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: adminUser.email,
          password: testPassword,
        });

      expect(response.status).toBe(401);
    });

    it("should reject invalid request data", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "invalid-email",
          password: "",
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe("GET /api/auth/me", () => {
    it("should return authenticated user details", async () => {
      const token = jwt.sign(
        { tokenVersion: 0 },
        env.JWT_SECRET,
        {
        algorithm: "HS256",
        subject: adminUser._id,
        expiresIn: "15m",
        }
      );
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.email).toBe(adminUser.email);
      expect(response.body.data.role).toBe("ADMIN");
      expect(response.body.data.passwordHash).toBeUndefined();
    });

    it("should reject requests without a token", async () => {
      const response = await request(app).get("/api/auth/me");

      expect(response.status).toBe(401);
    });

    it("should reject an invalid token", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer invalid-token");

      expect(response.status).toBe(401);
    });

    it("should reject tokens with an outdated token version", async () => {
      User.findById.mockResolvedValue({
        ...adminUser,
        tokenVersion: 1,
      });

      const token = jwt.sign(
        { tokenVersion: 0 },
        env.JWT_SECRET,
        {
          algorithm: "HS256",
          subject: adminUser._id,
          expiresIn: "15m",
        }
      );

      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(401);
    });
  });
});
