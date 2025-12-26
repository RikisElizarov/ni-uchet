import { useEffect, useMemo, useState } from "react";
import api from "../api";
import { isAdmin } from "../auth";

type Product = { id: number; sku: string; name: string; category: string; quantity: number; price: number; };
type Client = { id: number; name: string; created_at: string; };

type OrderItemOut = { product_id: number; quantity: number; price_at_order: number; line_total: number; };
type OrderOut = {
  id: number;
  customer: string;
  status: string;
  total_amount: number;
  created_at: string;
  items: OrderItemOut[];
  created_by_user_id: number;
  created_by_username: string;
};

const STATUSES = ["Новый", "В обработке", "Выполнен"] as const;

export default function OrdersPage() {
  const admin = isAdmin();

  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [orders, setOrders] = useState<OrderOut[]>([]);
  const [error, setError] = useState("");

  // создание заказа
  const [clientId, setClientId] = useState<number>(0);
  const [newClientName, setNewClientName] = useState("");
  const [productId, setProductId] = useState<number>(0);
  const [qty, setQty] = useState<number>(1);
  const [cart, setCart] = useState<{ product_id: number; quantity: number }[]>([]);

  const productsMap = useMemo(() => {
    const m = new Map<number, Product>();
    products.forEach((p) => m.set(p.id, p));
    return m;
  }, [products]);

  const clientsMap = useMemo(() => {
    const m = new Map<number, Client>();
    clients.forEach((c) => m.set(c.id, c));
    return m;
  }, [clients]);

  async function loadAll() {
    setError("");
    try {
      const [pRes, cRes, oRes] = await Promise.all([
        api.get<Product[]>("/products"),
        api.get<Client[]>("/clients"),
        api.get<OrderOut[]>("/orders"),
      ]);
      setProducts(pRes.data);
      setClients(cRes.data);
      setOrders(oRes.data);

      if (pRes.data.length > 0 && productId === 0) setProductId(pRes.data[0].id);
      if (cRes.data.length > 0 && clientId === 0) setClientId(cRes.data[0].id);
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Не удалось загрузить данные."));
    }
  }

  useEffect(() => { loadAll(); }, []);

  async function createClientQuick() {
    setError("");
    const name = newClientName.trim();
    if (name.length < 2) return;
    try {
      await api.post("/clients", { name });
      setNewClientName("");
      await loadAll();
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Ошибка добавления клиента"));
    }
  }

  function addToCart() {
    if (!productId || qty <= 0) return;
    setCart((prev) => [...prev, { product_id: productId, quantity: Number(qty) }]);
  }

  function removeFromCart(index: number) {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }

  async function createOrder() {
    setError("");

    const clientName = clientsMap.get(clientId)?.name || "";
    if (!clientName) {
      setError("Выберите клиента или добавьте нового.");
      return;
    }

    try {
      await api.post("/orders", { customer: clientName, items: cart });
      setCart([]);
      setQty(1);
      await loadAll();
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Ошибка создания заказа"));
    }
  }

  async function setStatus(orderId: number, status: string) {
    if (!admin) return;
    setError("");
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      await loadAll();
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Ошибка смены статуса"));
    }
  }

  return (
    <div className="card p-3">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h5 className="m-0">{admin ? "Заказы (все)" : "Мои заказы"}</h5>
        <button className="btn btn-outline-primary btn-sm" onClick={loadAll}>Обновить</button>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="card p-3 mb-3">
        <h6>Создать заказ</h6>

        <div className="row g-2 mb-2">
          <div className="col-md-6">
            <label className="form-label">Клиент</label>
            <select className="form-select" value={clientId} onChange={(e) => setClientId(Number(e.target.value))} disabled={clients.length === 0}>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="col-md-6">
            <label className="form-label">Быстро добавить клиента</label>
            <div className="d-flex gap-2">
              <input className="form-control" placeholder="Новый клиент" value={newClientName} onChange={(e) => setNewClientName(e.target.value)} />
              <button className="btn btn-outline-primary" onClick={createClientQuick} disabled={newClientName.trim().length < 2}>
                +
              </button>
            </div>
          </div>
        </div>

        <div className="row g-2 mb-2">
          <div className="col-md-10">
            <label className="form-label">Товар</label>
            <select className="form-select" value={productId} onChange={(e) => setProductId(Number(e.target.value))}>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name} (остаток: {p.quantity}, цена: {p.price})
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label">Кол-во</label>
            <input className="form-control" type="number" value={qty} min={1} onChange={(e) => setQty(Number(e.target.value))} />
          </div>
        </div>

        <div className="d-flex gap-2 mb-3">
          <button className="btn btn-outline-secondary" onClick={addToCart} disabled={products.length === 0 || clients.length === 0}>
            Добавить позицию
          </button>
          <button className="btn btn-primary" onClick={createOrder} disabled={clients.length === 0 || cart.length === 0}>
            Создать заказ
          </button>
        </div>

        <div className="table-responsive">
          <table className="table table-sm table-bordered align-middle">
            <thead>
              <tr><th>#</th><th>Товар</th><th>Кол-во</th><th style={{ width: 120 }}>Действия</th></tr>
            </thead>
            <tbody>
              {cart.map((it, idx) => {
                const p = productsMap.get(it.product_id);
                return (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>{p ? `${p.sku} — ${p.name}` : `product_id=${it.product_id}`}</td>
                    <td>{it.quantity}</td>
                    <td>
                      <button className="btn btn-outline-danger btn-sm" onClick={() => removeFromCart(idx)}>Удалить</button>
                    </td>
                  </tr>
                );
              })}
              {cart.length === 0 && (
                <tr><td colSpan={4} className="text-center text-muted py-3">Позиции не добавлены</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <h6>Список заказов</h6>
      <div className="table-responsive">
        <table className="table table-sm table-bordered align-middle">
          <thead>
            <tr>
              <th>ID</th>
              <th>Клиент</th>
              {admin && <th>Создал</th>}
              <th style={{ width: 220 }}>Статус</th>
              <th>Сумма</th>
              <th>Создан</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.id}</td>
                <td>{o.customer}</td>
                {admin && <td>{o.created_by_username}</td>}
                <td>
                  {admin ? (
                    <select className="form-select form-select-sm" value={o.status} onChange={(e) => setStatus(o.id, e.target.value)}>
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  ) : (
                    o.status
                  )}
                </td>
                <td>{o.total_amount}</td>
                <td>{new Date(o.created_at).toLocaleString()}</td>
              </tr>
            ))}

            {orders.length === 0 && (
              <tr><td colSpan={admin ? 6 : 5} className="text-center text-muted py-3">Заказов пока нет</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
