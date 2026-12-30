# VaultPay Financial Core – Debugging Prompts

This document contains prompts used to investigate, diagnose, and resolve development, integration, testing, and deployment issues encountered during the VaultPay Financial Core project.

The prompts are focused exclusively on debugging existing code and configurations.

## 1. Backend Debugging

- Review the backend error logs and identify the exact cause of the application startup failure.
- Investigate the API response and determine why the endpoint is returning an unexpected HTTP status code.
- Inspect the existing Express middleware configuration and identify any middleware-related errors.
- Diagnose environment variable validation failures and identify missing or incorrectly configured values.
- Investigate MongoDB connection failures using the available server logs.
- Identify the cause of failing backend tests without changing unrelated functionality.

## 2. Authentication and Security Debugging

- Investigate why the login API is returning an authentication error despite valid credentials.
- Diagnose JWT verification failures using the existing authentication middleware.
- Investigate unexpected 401 and 403 responses from protected API endpoints.
- Check whether password verification errors are caused by incorrect stored credentials or authentication configuration.
- Review API error responses and identify potential security-related configuration issues.

## 3. Invoice and Payment Debugging

- Investigate why an invoice payment request is failing and identify the source of the error.
- Diagnose incorrect payment status updates after receiving a payment gateway response.
- Inspect payment attempt records and identify inconsistencies between transaction IDs and invoice records.
- Investigate why a payment callback is not reaching the expected backend endpoint.
- Diagnose PayU hash verification failures using the existing request parameters and callback response.
- Investigate transaction verification failures returned by the PayU test gateway.
- Identify why a successful payment is not reflected in the corresponding invoice record.
- Investigate duplicate payment attempts or unexpected payment status changes.

## 4. Frontend Debugging

- Investigate browser console errors affecting the invoice dashboard.
- Diagnose API request failures using browser network logs.
- Identify why a frontend route is returning a 404 error after deployment.
- Investigate incorrect API base URL configuration in the deployed frontend.
- Diagnose unexpected rendering or navigation issues without changing unrelated components.
- Identify the cause of failed frontend build or lint commands.

## 5. CORS and Deployment Debugging

- Investigate CORS preflight failures between the deployed frontend and backend.
- Verify whether the configured frontend origin matches the deployed Vercel domain.
- Diagnose missing Access-Control-Allow-Origin response headers.
- Investigate deployment failures using Render build and runtime logs.
- Diagnose Vercel deployment errors and incorrect project configuration.
- Identify why nested React routes are returning 404 errors on Vercel.
- Investigate environment variable mismatches between local and deployed environments.
- Verify whether the deployed frontend and backend are communicating with the correct production URLs.

## 6. Email and Receipt Debugging

- Investigate SMTP authentication failures using the existing email service logs.
- Diagnose why a payment receipt email is not being delivered.
- Investigate PDF receipt generation errors and missing attachments.
- Identify why a generated receipt is not being stored or retrieved correctly.
- Diagnose email delivery status inconsistencies after successful payment settlement.

## 7. Testing and Validation

- Investigate failing Vitest test cases and identify the underlying cause.
- Diagnose unexpected Supertest API responses.
- Identify validation errors caused by incorrect request payloads.
- Investigate test environment configuration issues.
- Verify that previously passing tests remain unaffected after a bug fix.

## Debugging Approach

The debugging process follows these principles:

1. Reproduce the reported issue.
2. Inspect relevant source files, logs, and network responses.
3. Identify the root cause before modifying code.
4. Apply the smallest necessary correction.
5. Re-run relevant tests and validation commands.
6. Verify the fix in the local environment.
7. Verify the deployed application where applicable.
8. Check for regressions in existing functionality.

**Scope:** Debugging, error diagnosis, configuration verification, testing, and deployment troubleshooting only.