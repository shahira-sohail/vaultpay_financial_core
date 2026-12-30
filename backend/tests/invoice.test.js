import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import Invoice from "../src/models/Invoice.js";
import app from "../src/app.js";
import env from "../src/config/environment.js";

vi.mock("../src/models/User.js", () => ({
  default: {
    findOne: vi.fn(),
    findById: vi.fn(),
  },
}));

vi.mock("../src/models/Invoice.js", () => ({
  default: {
    find: vi.fn(),
    findById: vi.fn(),
  },
}));

const clientA = {
  _id: "64b000000000000000000001",
  name: "Client A",
  email: "clienta@example.com",
  role: "CLIENT",
  isActive: true,
  tokenVersion: 0,
};

const clientB = {
  _id: "64b000000000000000000002",
  name: "Client B",
  email: "clientb@example.com",
  role: "CLIENT",
  isActive: true,
  tokenVersion: 0,
};

const ownInvoice = {
  _id: "64b000000000000000000101",
  invoiceNumber: "INV-001",
  clientId: clientA._id,
  description: "Consulting services",
  amountMinor: 500000,
  currency: "INR",
  status: "UNPAID",
};

const otherInvoice = {
  _id: "64b000000000000000000102",
  invoiceNumber: "INV-002",
  clientId: clientB._id,
  description: "Consulting services",
  amountMinor: 750000,
  currency: "INR",
  status: "UNPAID",
};

const createToken = (user) =>
  jwt.sign(
    { tokenVersion: user.tokenVersion },
    env.JWT_SECRET,
    {
      algorithm: "HS256",
      subject: user._id,
      expiresIn: "15m",
    }
  );

describe("Invoice API - IDOR Prevention", () => {
  let token;

  beforeEach(() => {
    vi.clearAllMocks();

    token = createToken(clientA);

    User.findById.mockResolvedValue(clientA);
  });

  it("should allow a client to access their own invoice", async () => {
    Invoice.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue(ownInvoice),
    });

    const response = await request(app)
      .get(`/api/invoices/${ownInvoice._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.invoiceNumber).toBe("INV-001");
  });

  it("should block access to another client's invoice with 403", async () => {
    Invoice.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue(otherInvoice),
    });

    const response = await request(app)
      .get(`/api/invoices/${otherInvoice._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it("should return 404 when an invoice does not exist", async () => {
    Invoice.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    });

    const response = await request(app)
      .get("/api/invoices/64b000000000000000000999")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
  });

  it("should reject requests without authentication", async () => {
    const response = await request(app)
      .get(`/api/invoices/${ownInvoice._id}`);

    expect(response.status).toBe(401);
    expect(Invoice.findById).not.toHaveBeenCalled();
  });

  it("should return only the authenticated client's invoices", async () => {
    Invoice.find.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([ownInvoice]),
      }),
    });

    const response = await request(app)
      .get("/api/invoices")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].invoiceNumber).toBe("INV-001");

    expect(Invoice.find).toHaveBeenCalledWith({
      clientId: clientA._id,
    });
  });
});
