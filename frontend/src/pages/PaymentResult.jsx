import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock3, XCircle } from "lucide-react";
import "./PaymentResult.css";

export default function PaymentResult() {
  const [params] = useSearchParams();
  const status = params.get("status")?.toUpperCase();

  const result = {
    SUCCESS: {
      title: "Payment successful",
      message: "Your payment has been confirmed. Your invoice is being updated.",
      icon: <CheckCircle2 size={36} />,
      className: "result-success",
    },
    FAILED: {
      title: "Payment failed",
      message: "The payment could not be completed. Check your invoice status before trying again.",
      icon: <XCircle size={36} />,
      className: "result-failed",
    },
    CANCELLED: {
      title: "Payment cancelled",
      message: "The payment process was cancelled.",
      icon: <XCircle size={36} />,
      className: "result-failed",
    },
    REQUIRES_REVIEW: {
      title: "Payment under review",
      message: "The payment requires verification. Please check your invoice again shortly.",
      icon: <Clock3 size={36} />,
      className: "result-pending",
    },
    PROCESSING: {
      title: "Payment processing",
      message: "Your payment result is being verified. Refresh your invoices shortly.",
      icon: <Clock3 size={36} />,
      className: "result-pending",
    },
  }[status] || {
    title: "Payment status",
    message: "Please check your invoice dashboard for the latest payment status.",
    icon: <Clock3 size={36} />,
    className: "result-pending",
  };

  return (
    <main className="result-page">
      <section className="result-card">
        <div className={`result-icon ${result.className}`}>
          {result.icon}
        </div>

        <span className="eyebrow">VAULTPAY PAYMENT UPDATE</span>
        <h1>{result.title}</h1>
        <p>{result.message}</p>

        <Link to="/dashboard" className="result-button">
          Return to invoices
        </Link>

        <span className="result-footer">
          VaultPay Financial Core · Nexus Corporate Services
        </span>
      </section>
    </main>
  );
}