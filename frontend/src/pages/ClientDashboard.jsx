import { useEffect, useState } from "react";
import { ArrowUpRight, FileText, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";

import api from "../services/api";
import DashboardLayout from "../components/DashboardLayout";
import "./ClientDashboard.css";

const formatMoney = (amountMinor) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amountMinor / 100);

export default function ClientDashboard() {
  const navigate = useNavigate();

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadInvoices = async () => {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get("/invoices");
      setInvoices(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load your invoices."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    api.get("/invoices")
      .then(({ data }) => {
        if (active) {
          setInvoices(data.data);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Unable to load your invoices."
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const unpaid = invoices.filter((item) => item.status === "UNPAID");

  const outstanding = unpaid.reduce(
    (sum, item) => sum + item.amountMinor,
    0
  );

  return (
    <DashboardLayout
      title="My invoices"
      subtitle="Review your corporate billing and payment records."
    >
      <section className="client-stats">
        <article>
          <span>Total invoices</span>
          <strong>{invoices.length}</strong>
        </article>
        <article>
          <span>Outstanding invoices</span>
          <strong>{unpaid.length}</strong>
        </article>
        <article>
          <span>Outstanding balance</span>
          <strong>{formatMoney(outstanding)}</strong>
        </article>
      </section>

      <section className="client-invoices">
        <div className="client-invoice-heading">
          <div>
            <h2>Billing history</h2>
            <p>Your invoices and payment status</p>
          </div>

          <button
            className="secondary-button"
            onClick={loadInvoices}
            disabled={loading}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

        {error && <div className="dashboard-alert error-alert">{error}</div>}

        {loading ? (
          <div className="client-empty">Loading your invoices...</div>
        ) : invoices.length === 0 ? (
          <div className="client-empty">
            <FileText size={30} />
            <strong>No invoices available</strong>
            <span>Your invoices will appear here when issued.</span>
          </div>
        ) : (
          <div className="client-invoice-list">
            {invoices.map((invoice) => (
              <article className="client-invoice-card" key={invoice._id}>
                <div className="client-invoice-icon">
                  <FileText size={20} />
                </div>

                <div className="client-invoice-info">
                  <strong>{invoice.invoiceNumber}</strong>
                  <span>{invoice.description}</span>
                  <small>
                    Issued{" "}
                    {new Date(invoice.createdAt).toLocaleDateString("en-IN")}
                  </small>
                </div>

                <div className="client-invoice-amount">
                  <strong>{formatMoney(invoice.amountMinor)}</strong>
                  <span className={`status-pill ${invoice.status.toLowerCase()}`}>
                    {invoice.status}
                  </span>
                </div>

                {invoice.status === "UNPAID" && (
                  <button
                    className="pay-invoice-button"
                    onClick={() =>
                      navigate(`/invoice/${invoice._id}/pay`)
                    }
                  >
                    Pay invoice <ArrowUpRight size={16} />
                  </button>
                )}

                {invoice.status === "PAID" && (
                  <span className="paid-label">Payment complete</span>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </DashboardLayout>
  );
}