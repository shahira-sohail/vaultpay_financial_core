cat > README.md <<'EOF'
# VaultPay Financial Core

A secure, role-based B2B financial portal for corporate invoice management and online payments.

## Overview

VaultPay Financial Core allows administrators to manage corporate invoices and clients to securely access and pay their own invoices.

The application includes authentication, role-based authorization, invoice ownership checks, PayU payment processing, payment verification, and automated PDF receipt delivery.

## Key Features

- Secure authentication using JWT and Argon2 password hashing.
- Role-based access for administrators and clients.
- Invoice creation and management.
- Client invoice ownership validation to prevent unauthorized access.
- Corporate card payments through PayU Hosted Checkout.
- Payment callback hash validation and server-side payment verification.
- Invoice settlement only after successful payment verification.
- PDF receipt generation using PDFKit.
- Receipt storage using MongoDB GridFS.
- Automated receipt delivery through Gmail SMTP.
- Request validation using Zod.
- Security middleware, rate limiting, and structured logging.

## Technology Stack

### Frontend
- React
- Vite
- React Router
- Axios
- Lucide React

### Backend
- Node.js
- Express
- MongoDB and Mongoose
- JWT and Argon2
- Zod
- PayU
- PDFKit
- Nodemailer
- Pino

### Testing
- Vitest
- Supertest

## Project Structure

```text
vaultpay-financial-core/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md