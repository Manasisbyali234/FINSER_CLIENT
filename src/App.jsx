import React from 'react';
import { NavLink, Navigate, Route, Routes, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Dealers from './pages/Dealers.jsx';
import Customers from './pages/Customers.jsx';
import CustomerDetail from './pages/CustomerDetail.jsx';
import Applications from './pages/Applications.jsx';
import NewApplication from './pages/NewApplication.jsx';
import ApplicationDetail from './pages/ApplicationDetail.jsx';
import Loans from './pages/Loans.jsx';
import LoanDetail from './pages/LoanDetail.jsx';
import Collections from './pages/Collections.jsx';
import UnpaidEmis from './pages/UnpaidEmis.jsx';
import Users from './pages/Users.jsx';
import AuditLog from './pages/AuditLog.jsx';
import PnL from './pages/PnL.jsx';
import BalanceSheet from './pages/BalanceSheet.jsx';
import Expenses from './pages/Expenses.jsx';
import CustomerLedger from './pages/CustomerLedger.jsx';
import Reports from './pages/Reports.jsx';
import VehicleStatement from './pages/VehicleStatement.jsx';

const Icon = ({ d, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="sidebar-icon">
    <path d={d} />
  </svg>
);

const ICONS = {
  dashboard: 'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10',
  applications: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2 M9 5a2 2 0 002 2h2a2 2 0 002-2 M9 5a2 2 0 012-2h2a2 2 0 012 2',
  customers: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2 M9 11a4 4 0 100-8 4 4 0 000 8z M23 21v-2a4 4 0 00-3-3.87 M16 3.13a4 4 0 010 7.75',
  dealers: 'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z',
  loans: 'M12 2L2 7l10 5 10-5-10-5z M2 17l10 5 10-5 M2 12l10 5 10-5',
  collections: 'M22 12h-4l-3 9L9 3l-3 9H2',
  unpaid: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z',
  users: 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2 M12 11a4 4 0 100-8 4 4 0 000 8z',
  audit: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  pnl: 'M12 20V10 M18 20V4 M6 20v-4',
  balancesheet: 'M3 3h18v18H3z M3 9h18 M3 15h18 M9 3v18',
  expenses: 'M12 2a10 10 0 100 20A10 10 0 0012 2zm1 14H11v-2h2v2zm0-4H11V7h2v5z',
  ledger: 'M4 6h16M4 10h16M4 14h10',
  reports: 'M9 17H7a2 2 0 01-2-2V5a2 2 0 012-2h10a2 2 0 012 2v3 M13 21l3-3m0 0l3-3m-3 3H9',
  vehicleStmt: 'M9 17H5a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v5 M12 12h.01 M16 16h.01 M20 16h.01 M16 20h.01 M20 20h.01 M12 20h.01',
};

function Shell() {
  const { user, loading, logout, can } = useAuth();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  if (loading) return <div className="loading"><div className="spinner" />Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;

  const initials = user.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';

  const isHO   = can('HEAD_OFFICE');
  const hasApps = can('HEAD_OFFICE', 'SALES_EXECUTIVE', 'CREDIT_OFFICER', 'CREDIT_MANAGER');
  const hasCust = can('HEAD_OFFICE', 'SALES_EXECUTIVE', 'CREDIT_OFFICER', 'CREDIT_MANAGER');
  const hasDlr  = can('HEAD_OFFICE', 'SALES_EXECUTIVE');
  const hasLoans= can('HEAD_OFFICE', 'CREDIT_OFFICER', 'CREDIT_MANAGER', 'ACCOUNTS_EXECUTIVE', 'COLLECTION_MANAGER', 'AUDITOR');
  const hasColl = can('HEAD_OFFICE', 'ACCOUNTS_EXECUTIVE', 'COLLECTION_MANAGER', 'FIELD_COLLECTOR', 'AUDITOR');
  const hasUnpd = can('HEAD_OFFICE', 'ACCOUNTS_EXECUTIVE', 'COLLECTION_MANAGER', 'FIELD_COLLECTOR');
  const hasAcct = can('HEAD_OFFICE', 'ACCOUNTS_EXECUTIVE');
  const hasLedg = can('HEAD_OFFICE', 'ACCOUNTS_EXECUTIVE', 'COLLECTION_MANAGER', 'CREDIT_MANAGER');
  const hasRpt  = can('HEAD_OFFICE', 'ACCOUNTS_EXECUTIVE', 'COLLECTION_MANAGER', 'AUDITOR');

  const sections = [
    {
      title: 'Main Menu',
      links: [
        { to: '/', label: 'Dashboard', icon: 'dashboard', show: true, end: true },
        { to: '/applications', label: 'Applications', icon: 'applications', show: hasApps },
        { to: '/customers', label: 'Customers', icon: 'customers', show: hasCust },
        { to: '/dealers', label: 'Dealers', icon: 'dealers', show: hasDlr },
      ],
    },
    {
      title: 'Loans & Collections',
      links: [
        { to: '/loans', label: 'Loans', icon: 'loans', show: hasLoans },
        { to: '/collections', label: 'Collections', icon: 'collections', show: hasColl },
        { to: '/unpaid-emis', label: 'Unpaid EMIs', icon: 'unpaid', show: hasUnpd },
      ],
    },
    {
      title: 'Accounts',
      links: [
        { to: '/pnl', label: 'P&L Statement', icon: 'pnl', show: hasAcct },
        { to: '/balance-sheet', label: 'Balance Sheet', icon: 'balancesheet', show: hasAcct },
        { to: '/expenses', label: 'Office Expenses', icon: 'expenses', show: hasAcct },
        { to: '/customer-ledger', label: 'Customer Ledger', icon: 'ledger', show: hasLedg },
        { to: '/vehicle-statement', label: 'Vehicle Statement', icon: 'vehicleStmt', show: hasAcct },
        { to: '/reports', label: 'Reports', icon: 'reports', show: hasRpt },
      ],
    },
    {
      title: 'Admin',
      links: [
        { to: '/users', label: 'Users', icon: 'users', show: isHO },
        { to: '/audit', label: 'Audit Log', icon: 'audit', show: can('HEAD_OFFICE', 'AUDITOR') },
      ],
    },
  ];

  return (
    <div className="layout">
      <div className={`sidebar-overlay${sidebarOpen ? ' open' : ''}`} onClick={() => setSidebarOpen(false)} />
      <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">🏍</div>
          <div className="sidebar-logo-text">
            <strong>2W Finance</strong>
            <span>ERP Platform</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {sections.map((sec) => {
            const visible = sec.links.filter((l) => l.show);
            if (!visible.length) return null;
            return (
              <React.Fragment key={sec.title}>
                <div className="sidebar-section">{sec.title}</div>
                {visible.map(({ to, label, icon, end }) => (
                  <NavLink key={to} to={to} end={end} className={({ isActive }) => isActive ? 'active' : ''} onClick={() => setSidebarOpen(false)}>
                    <Icon d={ICONS[icon]} />
                    {label}
                  </NavLink>
                ))}
              </React.Fragment>
            );
          })}
        </nav>
      </aside>

      <div className="main">
        <div className="topbar">
          <div className="topbar-left">
            <button className="hamburger" onClick={() => setSidebarOpen((v) => !v)} aria-label="Toggle menu">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <span className="topbar-branch">📍 {user.branch || 'Head Office'}</span>
          </div>
          <div className="topbar-right">
            <div className="topbar-user">
              <div className="topbar-avatar">{initials}</div>
              <div>
                <div className="topbar-name">{user.name}</div>
              </div>
              <span className="badge">{user.role?.replace(/_/g, ' ')}</span>
            </div>
            <button className="secondary" style={{ padding: '6px 12px', fontSize: 12 }} onClick={logout}>Sign out</button>
          </div>
        </div>
        <div className="content"><Outlet /></div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Shell />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/applications" element={<Applications />} />
        <Route path="/applications/new" element={<NewApplication />} />
        <Route path="/applications/:id" element={<ApplicationDetail />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/customers/:id" element={<CustomerDetail />} />
        <Route path="/dealers" element={<Dealers />} />
        <Route path="/loans" element={<Loans />} />
        <Route path="/loans/:id" element={<LoanDetail />} />
        <Route path="/collections" element={<Collections />} />
        <Route path="/unpaid-emis" element={<UnpaidEmis />} />
        <Route path="/pnl" element={<PnL />} />
        <Route path="/balance-sheet" element={<BalanceSheet />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/customer-ledger" element={<CustomerLedger />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/vehicle-statement" element={<VehicleStatement />} />
        <Route path="/users" element={<Users />} />
        <Route path="/audit" element={<AuditLog />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
