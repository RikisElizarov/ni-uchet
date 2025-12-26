import { useEffect, useState } from "react";
import { BrowserRouter, NavLink, Navigate, Route, Routes } from "react-router-dom";
import api from "./api";
import { clearAuth, getMe, getToken, isAdmin, setMe } from "./auth";

import DashboardPage from "./pages/DashboardPage";
import ProductsPage from "./pages/ProductsPage";
import OrdersPage from "./pages/OrdersPage";
import ClientsPage from "./pages/ClientsPage";
import StatsPage from "./pages/StatsPage";
import LoginPage from "./pages/LoginPage";

export default function App() {
  const [ready, setReady] = useState(false);
  const [me, setMeState] = useState(getMe());

  const admin = isAdmin();
  const token = getToken();

  async function refreshMe() {
    try {
      const res = await api.get("/auth/me");
      setMe(res.data);
      setMeState(res.data);
    } catch {
      clearAuth();
      setMeState(null);
    } finally {
      setReady(true);
    }
  }

  useEffect(() => {
    if (token) refreshMe();
    else setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function logout() {
    try { await api.post("/auth/logout"); } catch {}
    clearAuth();
    setMeState(null);
  }

  if (!ready) return <div style={{ padding: 20 }}>Загрузка...</div>;
  if (!token || !me) return <LoginPage onDone={() => refreshMe()} />;

  const defaultPath = admin ? "/" : "/orders";

  return (
    <BrowserRouter basename="/app">
      <div>
        <h3 className="app-title">ООО «Национальная Инициатива» — учёт (MVP)</h3>

        <div className="app-topbar">
          <div className="app-nav">
            {admin && (
              <NavLink to="/" className={({ isActive }) => (isActive ? "btn btn-primary btn-sm" : "btn btn-link btn-sm")}>
                Главная
              </NavLink>
            )}

            <NavLink to="/products" className={({ isActive }) => (isActive ? "btn btn-primary btn-sm" : "btn btn-link btn-sm")}>
              Товары
            </NavLink>

            <NavLink to="/orders" className={({ isActive }) => (isActive ? "btn btn-primary btn-sm" : "btn btn-link btn-sm")}>
              Заказы
            </NavLink>

            {admin && (
              <NavLink to="/clients" className={({ isActive }) => (isActive ? "btn btn-primary btn-sm" : "btn btn-link btn-sm")}>
                Клиенты
              </NavLink>
            )}

            {admin && (
              <NavLink to="/stats" className={({ isActive }) => (isActive ? "btn btn-primary btn-sm" : "btn btn-link btn-sm")}>
                Статистика
              </NavLink>
            )}
          </div>

          <div className="app-user">
            <div className="text-muted" style={{ fontSize: 13 }}>
              {me.username} ({me.role})
            </div>
            <button className="btn btn-outline-secondary btn-sm" onClick={logout}>
              Выйти
            </button>
          </div>
        </div>

        <Routes>
          <Route path="/" element={admin ? <DashboardPage /> : <Navigate to="/orders" replace />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/clients" element={admin ? <ClientsPage /> : <Navigate to="/orders" replace />} />
          <Route path="/stats" element={admin ? <StatsPage /> : <Navigate to="/orders" replace />} />
          <Route path="*" element={<Navigate to={defaultPath} replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
