import { useEffect, useState } from "react";
import api from "../api";

type LowStockItem = { id: number; sku: string; name: string; quantity: number };
type DashboardData = { total_products_quantity: number; active_orders_count: number; low_stock: LowStockItem[] };

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    try {
      const res = await api.get<DashboardData>("/dashboard");
      setData(res.data);
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Не удалось загрузить Dashboard"));
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="card p-3">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h5 className="m-0">Главная (Dashboard)</h5>
        <button className="btn btn-outline-primary btn-sm" onClick={load}>Обновить</button>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      {data && (
        <>
          <div className="row g-2 mb-3">
            <div className="col-md-6">
              <div className="card p-3">
                <div className="text-muted">Всего единиц товара на складе</div>
                <div style={{ fontSize: 28, fontWeight: 700 }}>{data.total_products_quantity}</div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="card p-3">
                <div className="text-muted">Активных заказов (не “Выполнен”)</div>
                <div style={{ fontSize: 28, fontWeight: 700 }}>{data.active_orders_count}</div>
              </div>
            </div>
          </div>

          <h6>Товары с низким остатком (≤ 5)</h6>
          <div className="table-responsive">
            <table className="table table-sm table-bordered align-middle">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>SKU</th>
                  <th>Название</th>
                  <th>Остаток</th>
                </tr>
              </thead>
              <tbody>
                {data.low_stock.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>{p.sku}</td>
                    <td>{p.name}</td>
                    <td>{p.quantity}</td>
                  </tr>
                ))}
                {data.low_stock.length === 0 && (
                  <tr>
                    <td colSpan={4} className="text-center text-muted py-3">Всё ок — низких остатков нет</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
