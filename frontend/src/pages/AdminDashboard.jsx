import { useEffect, useState } from "react";
import {
  Plus,
  RefreshCw,
  FileText,
  Users,
  IndianRupee,
} from "lucide-react";

import api from "../services/api";
import DashboardLayout from "../components/DashboardLayout";
import "./AdminDashboard.css";

const formatMoney = (amountMinor) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amountMinor / 100);

export default function AdminDashboard() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    clientEmail: "",
    description: "",
    amount: "",
  });

  const loadInvoices = async () => {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get("/admin/invoices");
      setInvoices(data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load invoices."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    api.get("/admin/invoices")
      .then(({ data }) => {
        if (active) {
          setInvoices(data.data);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Unable to load invoices."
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

  const handleCreate = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await api.post("/admin/invoices", {
        clientEmail: form.clientEmail,
        description: form.description,
        amount: Number(form.amount),
      });

      setForm({
        clientEmail: "",
        description: "",
        amount: "",
      });

      setShowForm(false);
      setSuccess("Invoice created successfully.");
      await loadInvoices();
    } catch (err) {
      setError(
        err.response?.data?.message || "Invoice creation failed."
      );
    } finally {
      setSaving(false);
    }
  };

  const totalValue = invoices.reduce(
    (sum, invoice) => sum + invoice.amountMinor,
    0
  );

  const paidCount = invoices.filter(
    (invoice) => invoice.status === "PAID"
  ).length;

  return (
    <DashboardLayout
      title="Overview"
      subtitle="Manage corporate invoices and client billing."
    >
      <section className="admin-stats">
        <article className="stat-card">
          <span className="stat-icon"><FileText size={19} /></span>
          <span className="stat-label">Total invoices</span>
          <strong>{invoices.length}</strong>
        </article>

        <article className="stat-card">
          <span className="stat-icon"><IndianRupee size={19} /></span>
          <span className="stat-label">Total invoice value</span>
          <strong>{formatMoney(totalValue)}</strong>
        </article>

        <article className="stat-card">
          <span className="stat-icon"><Users size={19} /></span>
          <span className="stat-label">Paid invoices</span>
          <strong>{paidCount}</strong>
        </article>
      </section>

      <section className="invoice-section">
        <div className="section-toolbar">
          <div>
            <h2>All invoices</h2>
            <p>Corporate billing records</p>
          </div>

          <div className="toolbar-actions">
            <button
              className="secondary-button"
              onClick={loadInvoices}
              disabled={loading}
            >
              <RefreshCw size={16} /> Refresh
            </button>
            <button
              className="primary-button"
              onClick={() => {
                setError("");
                setSuccess("");
                setShowForm(!showForm);
              }}
            >
              <Plus size={17} /> Create invoice
            </button>
          </div>
        </div>

        {showForm && (
          <form className="create-invoice-form" onSubmit={handleCreate}>
            <h3>Create a client invoice</h3>
            <p>Enter an existing, active client account.</p>

            <div className="admin-form-grid">
              <label>
                Client email
                <input
                  type="email"
                  required
                  maxLength={254}
                  placeholder="client@company.com"
                  value={form.clientEmail}
                  onChange={(e) =>
                    setForm({ ...form, clientEmail: e.target.value })
                  }
                />
              </label>

              <label>
                Amount (INR)
                <input
                  type="number"
                  required
                  min="5000"
                  max="50000"
                  step="0.01"
                  placeholder="15000"
                  value={form.amount}
                  onChange={(e) =>
                    setForm({ ...form, amount: e.target.value })
                  }
                />
              </label>

              <label className="description-field">
                Invoice description
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={1000}
                  placeholder="Corporate consulting services"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </label>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving ? "Creating..." : "Create invoice"}
              </button>
            </div>
          </form>
        )}

        {error && <div className="dashboard-alert error-alert">{error}</div>}
        {success && <div className="dashboard-alert success-alert">{success}</div>}

        {loading ? (
          <div className="table-state">Loading invoice records...</div>
        ) : invoices.length === 0 ? (
          <div className="table-state">
            <FileText size={28} />
            <strong>No invoices found</strong>
            <span>Create an invoice to get started.</span>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="invoice-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Client</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice._id}>
                    <td className="invoice-number">{invoice.invoiceNumber}</td>
                    <td>
                      <strong>{invoice.clientId?.name || "Client"}</strong>
                      <small>{invoice.clientId?.email || "—"}</small>
                    </td>
                    <td className="description-cell">{invoice.description}</td>
                    <td className="amount-cell">{formatMoney(invoice.amountMinor)}</td>
                    <td>
                      <span className={`status-pill ${invoice.status.toLowerCase()}`}>
                        {invoice.status}
                      </span>
                    </td>
                    <td>
                      {new Date(invoice.createdAt).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </DashboardLayout>
  );
}