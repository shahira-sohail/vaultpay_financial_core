# VaultPay Financial Core

**A secure, role-based B2B financial portal for corporate invoice management, payment processing, and automated receipt delivery.**

<p align="center">
  <strong>React · Node.js · Express · MongoDB · PayU</strong>
</p>

## Screenshots
![screenshots](C:\Users\shahi\OneDrive\Desktop\Projects\vaultpay-financial-core\Screenshots)

## Live Application

| Component | Deployment |
|---|---|
| Frontend | [VaultPay Web Application](https://vaultpayfrontend.vercel.app/) |
| Backend API | [VaultPay Backend](https://vaultpay-financial-core-backend.onrender.com/) |
| Source Code | [GitHub Repository](https://github.com/shahira-sohail/vaultpay_financial_core) |

## Overview

VaultPay Financial Core is a B2B financial management application designed to simplify corporate invoice management and online payments.

The platform provides separate administrator and client access. Administrators can manage invoices, while clients can securely access their own invoices and initiate payments.

The backend handles authentication, authorization, invoice ownership verification, payment processing, payment verification, invoice settlement, PDF receipt generation, and automated email delivery.

The application is designed around secure server-side operations, clear separation of responsibilities, and reliable payment settlement.

## Key Features

### Authentication and Authorization
- JWT-based authentication.
- Password hashing using Argon2.
- Role-based access control for administrators and clients.
- Protected frontend routes.
- Server-side authorization middleware.

### Invoice Management
- Administrator-controlled invoice creation and management.
- Invoice status and payment tracking.
- Client-specific invoice access.
- Ownership validation to prevent Insecure Direct Object Reference (IDOR) vulnerabilities.

### Payment Processing
- PayU Hosted Checkout integration.
- Payment attempt tracking.
- Payment callback handling.
- Reverse hash validation.
- Server-side payment verification.
- Invoice and transaction amount validation.
- Controlled invoice settlement after successful verification.

### Automated PDF Receipts
- PDF receipt generation using PDFKit.
- Receipt storage using MongoDB GridFS.
- Automated email delivery through Nodemailer and Gmail SMTP.
- Receipt delivery tracking and retry support.

### Security and Validation
- Request validation using Zod.
- Security headers using Helmet.
- Rate limiting.
- Centralized error handling.
- Structured logging using Pino.
- Environment-based configuration.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite |
| Routing | React Router |
| HTTP Client | Axios |
| Icons | Lucide React |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | JWT, Argon2 |
| Validation | Zod |
| Payment Gateway | PayU |
| PDF Generation | PDFKit |
| File Storage | MongoDB GridFS |
| Email Delivery | Nodemailer, Gmail SMTP |
| Logging | Pino, Pino HTTP |
| Testing | Vitest, Supertest |
| Deployment | Vercel, Render |

## Project Architecture

```text
vaultpay-financial-core/
│
├── backend/
│   ├── scripts/
│   │   ├── provisionAdmin.js
│   │   └── provisionClient.js
│   │
│   ├── src/
│   │   ├── config/
│   │   ├── constants/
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
│   │
│   ├── tests/
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── index.css
│   │
│   ├── .env.example
│   └── package.json
│
├── .gitignore
└── README.md
```

## Application Workflow

### Authentication
1. The user submits login credentials.
2. The backend validates the credentials.
3. Password verification is performed using Argon2.
4. A JWT is issued after successful authentication.
5. Protected API routes validate the token and user role.

### Invoice Access
1. Administrators manage corporate invoices.
2. Clients request their invoice records.
3. The backend verifies the authenticated user's identity and invoice ownership.
4. Unauthorized access to another client's invoice is rejected.

### Payment and Settlement
1. An authorized client initiates payment for an invoice.
2. The backend creates and tracks a payment attempt.
3. The client is redirected to PayU Hosted Checkout.
4. PayU returns the payment response to the backend callback endpoint.
5. The backend validates the response hash and verifies the transaction with PayU.
6. Invoice and payment details are checked before settlement.
7. The invoice is marked as paid only after successful server-side verification.

### Receipt Generation and Delivery
1. Successful payment settlement triggers receipt processing.
2. A PDF receipt is generated.
3. The PDF is stored in MongoDB GridFS.
4. Nodemailer sends the receipt through the configured SMTP service.
5. Receipt delivery status is tracked for reliability.

## Local Development Setup

### Prerequisites

Install the following:

- Node.js and npm
- MongoDB database
- Git
- PayU test merchant credentials
- Gmail account with an App Password for SMTP receipt delivery

### 1. Clone the Repository

```bash
git clone https://github.com/shahira-sohail/vaultpay_financial_core.git
cd vaultpay_financial_core
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create the backend environment file:

```bash
cp .env.example .env
```

For Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Configure the following variables in `backend/.env`:

| Variable | Description |
|---|---|
| `NODE_ENV` | Application environment |
| `PORT` | Backend server port |
| `CLIENT_URL` | Frontend application origin |
| `BACKEND_URL` | Public backend URL |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Strong JWT signing secret |
| `JWT_EXPIRES_IN` | JWT expiration duration |
| `LOG_LEVEL` | Logging level |
| `PAYU_KEY` | PayU merchant key |
| `PAYU_SALT` | Matching PayU merchant salt |
| `PAYU_BASE_URL` | PayU checkout endpoint |
| `PAYU_VERIFY_URL` | PayU payment verification endpoint |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP server port |
| `SMTP_USER` | SMTP account email |
| `SMTP_APP_PASSWORD` | Gmail App Password |
| `SMTP_FROM` | Receipt sender address |

Example local configuration:

```env
NODE_ENV=development
PORT=5000

CLIENT_URL=http://localhost:5173
BACKEND_URL=http://localhost:5000

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_long_random_secret_at_least_32_characters
JWT_EXPIRES_IN=15m

LOG_LEVEL=info

PAYU_KEY=your_test_merchant_key
PAYU_SALT=your_matching_test_merchant_salt

PAYU_BASE_URL=https://test.payu.in
PAYU_VERIFY_URL=https://test.payu.in/merchant/postservice.php?form=2

SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your_email@gmail.com
SMTP_APP_PASSWORD=your_gmail_app_password
SMTP_FROM=your_email@gmail.com
```

Start the backend development server:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### 3. Frontend Setup

Open another terminal from the project root:

```bash
cd frontend
npm install
```

Create the frontend environment file:

```bash
cp .env.example .env
```

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

The frontend runs at:

`http://localhost:5173`

## Testing

### Backend Tests

The backend uses Vitest and Supertest.

Run the complete backend test suite:

```bash
cd backend
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

The test suite covers authentication, invoice access, payment handling, PayU hash validation, payment verification, settlement, and receipt delivery.

### Frontend Linting

```bash
cd frontend
npm run lint
```

### Frontend Production Build

```bash
npm run build
```

The production build is generated in the `frontend/dist` directory.

## Deployment

### Backend Deployment — Render

The backend is deployed using Render.

Configuration:

| Setting | Value |
|---|---|
| Repository | `vaultpay_financial_core` |
| Branch | `main` |
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |

Configure the backend environment variables in the Render dashboard.

Deployment URL:

https://vaultpay-financial-core-backend.onrender.com/

### Frontend Deployment — Vercel

The frontend is deployed using Vercel.

Configuration:

| Setting | Value |
|---|---|
| Repository | `vaultpay_financial_core` |
| Branch | `main` |
| Root Directory | `frontend` |
| Framework | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Configure the following environment variable in Vercel:

```env
VITE_API_URL=https://vaultpay-financial-core-backend.onrender.com/api
```

Deployment URL:

https://vaultpayfrontend.vercel.app/

Ensure the backend `CLIENT_URL` matches the deployed frontend origin.

## Payment Gateway Implementation Note

The original project specification referenced Stripe webhook-based payment processing using Stripe's webhook signature verification mechanism.

For this implementation, **PayU Hosted Checkout was selected as the payment gateway alternative**.

The implemented PayU flow includes:

- Payment initiation.
- Callback processing.
- Reverse hash validation.
- Server-side transaction verification.
- Invoice and amount validation.
- Controlled payment settlement.

This implementation uses PayU and does not claim compatibility with Stripe's `stripe.webhooks.constructEvent` mechanism.

The deployed application currently uses the PayU test gateway configuration. Live payment processing requires valid live merchant credentials and the corresponding production environment configuration.

## Security Considerations

- Never commit `.env` files or actual credentials.
- Keep JWT signing secrets private and sufficiently strong.
- Use matching PayU merchant key and salt credentials.
- Keep payment verification on the backend.
- Do not trust frontend payment success responses as proof of settlement.
- Use HTTPS for production deployments.
- Configure restrictive CORS origins.
- Use separate test and live payment credentials.
- Keep SMTP credentials and database connection strings server-side.

## Future Improvements

- Stripe integration to support the original Stripe-specific webhook requirement.
- Production hardening and monitoring.
- Expanded payment reconciliation and operational reporting.
- Additional automated integration and security tests.

## Author

**Shahira Sohail**

- GitHub: [shahira-sohail](https://github.com/shahira-sohail)
- LinkedIn: [Shahira Sohail](https://linkedin.com/in/shahira-sohail-a106b0310)

---

*VaultPay Financial Core — Secure invoice management and payment processing for corporate workflows.*