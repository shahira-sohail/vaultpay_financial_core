import { useEffect, useState } from "react";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import api from "../services/api";
import DashboardLayout from "../components/DashboardLayout";
import "./PaymentPage.css";

const formatMoney = (amountMinor) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amountMinor / 100);

export default function PaymentPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState(null);
  const [phone, setPhone] = useState("");
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/invoices/${id}`)
      .then(({ data }) => setInvoice(data.data))
      .catch((err) => {
        setError(
          err.response?.data?.message || "Unable to load invoice."
        );
      })
      .finally(() => setLoading(false));
  }, [id]);

  const initiatePayment = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const { data } = await api.post(`/invoices/${id}/payment`, {
        phone,
      });

      setPayment(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to initiate payment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Payment" subtitle="Preparing invoice details.">
        <div className="payment-state">Loading invoice...</div>
      </DashboardLayout>
    );
  }

  if (!invoice) {
    return (
      <DashboardLayout title="Invoice unavailable" subtitle="Payment could not be started.">
        <div className="payment-state">
          {error || "Invoice not found."}
          <button
            className="secondary-button"
            onClick={() => navigate("/dashboard")}
          >
            Back to invoices
          </button>
        </div>
      </DashboardLayout>
    );
  }

  if (invoice.status !== "UNPAID") {
    return (
      <DashboardLayout title="Payment unavailable" subtitle="This invoice is not payable.">
        <div className="payment-state">
          This invoice is currently {invoice.status.toLowerCase()}.
          <button
            className="secondary-button"
            onClick={() => navigate("/dashboard")}
          >
            Back to invoices
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Secure payment"
      subtitle="Review your invoice before continuing to PayU."
    >
      <section className="payment-layout">
        <div className="payment-summary">
          <button
            className="back-link"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={15} /> Back to invoices
          </button>

          <span className="eyebrow">INVOICE SUMMARY</span>
          <h2>{invoice.invoiceNumber}</h2>
          <p>{invoice.description}</p>

          <div className="payment-total">
            <span>Amount due</span>
            <strong>{formatMoney(invoice.amountMinor)}</strong>
          </div>

          <div className="payment-security">
            <ShieldCheck size={19} />
            <span>Payment is processed through the PayU gateway.</span>
          </div>
        </div>

        <div className="payment-form-panel">
          {payment ? (
            <>
              <span className="eyebrow">READY TO CONTINUE</span>
              <h2>Proceed to PayU</h2>
              <p className="payment-help">
                Your secure checkout session has been created.
                Continue to the PayU payment page.
              </p>

              <form
                action={payment.checkoutUrl}
                method="POST"
                className="payu-form"
              >
                {Object.entries(payment.params || {}).map(([key, value]) => (
                  <input
                    key={key}
                    type="hidden"
                    name={key}
                    value={value ?? ""}
                  />
                ))}

                <button type="submit" className="payu-submit">
                  Continue to payment <LockKeyhole size={17} />
                </button>
              </form>

              <p className="payment-disclaimer">
                You will be redirected to PayU to complete the transaction.
              </p>
            </>
          ) : (
            <form onSubmit={initiatePayment}>
              <span className="eyebrow">PAYMENT DETAILS</span>
              <h2>Continue securely</h2>
              <p className="payment-help">
                Enter your 10-digit mobile number to create a payment session.
              </p>

              <label htmlFor="phone">Mobile number</label>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(event) =>
                  setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))
                }
                required
              />

              {error && <div className="dashboard-alert error-alert">{error}</div>}

              <button
                type="submit"
                className="payu-submit"
                disabled={submitting}
              >
                {submitting ? "Preparing checkout..." : "Proceed to PayU"}
                <LockKeyhole size={17} />
              </button>
            </form>
          )}
        </div>
      </section>
    </DashboardLayout>
  );
}