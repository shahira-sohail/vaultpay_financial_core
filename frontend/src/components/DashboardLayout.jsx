import { LogOut, Wallet } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import "./DashboardLayout.css";

export default function DashboardLayout({ children, title, subtitle }) {
  const { user, logout } = useAuth();

  return (
    <div className="dashboard-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <span className="topbar-logo"><Wallet size={20} /></span>
          <span>VaultPay</span>
          <span className="topbar-divider">/</span>
          <span className="topbar-section">Financial Core</span>
        </div>

        <div className="topbar-user">
          <div className="user-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>
          <div className="user-details">
            <strong>{user?.name}</strong>
            <span>{user?.role}</span>
          </div>
          <button
            className="logout-button"
            onClick={logout}
            title="Sign out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        <div className="dashboard-heading">
          <div>
            <span className="eyebrow">NEXUS CORPORATE SERVICES</span>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
        </div>
        {children}
      </main>

      <footer className="dashboard-footer">
        <span>VaultPay Financial Core</span>
        <span>Secure corporate payments</span>
      </footer>
    </div>
  );
}