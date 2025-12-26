import { useEffect, useState } from "react";
import api from "../api";

type Client = { id: number; name: string; created_at: string };

export default function ClientsPage() {
  const [items, setItems] = useState<Client[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get<Client[]>("/clients");
      setItems(res.data);
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Не удалось загрузить клиентов"));
    } finally {
      setLoading(false);
    }
  }

  async function createClient() {
    setError("");
    try {
      await api.post("/clients", { name });
      setName("");
      await load();
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Ошибка добавления клиента"));
    }
  }

  async function removeClient(id: number) {
    if (!window.confirm("Удалить клиента?")) return;
    setError("");
    try {
      await api.delete(`/clients/${id}`);
      await load();
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Ошибка удаления клиента"));
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="card p-3">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h5 className="m-0">Клиенты</h5>
        <button className="btn btn-outline-primary btn-sm" onClick={load} disabled={loading}>Обновить</button>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="row g-2 mb-3">
        <div className="col-md-8">
          <input className="form-control" placeholder="Название клиента" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="col-md-4">
          <button className="btn btn-primary w-100" onClick={createClient} disabled={name.trim().length < 2}>
            Добавить клиента
          </button>
        </div>
      </div>

      <div className="table-responsive">
        <table className="table table-sm table-bordered align-middle">
          <thead>
            <tr><th style={{ width: 80 }}>ID</th><th>Название</th><th style={{ width: 160 }}>Действия</th></tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>{c.name}</td>
                <td>
                  <button className="btn btn-outline-danger btn-sm" onClick={() => removeClient(c.id)}>Удалить</button>
                </td>
              </tr>
            ))}
            {!loading && items.length === 0 && (
              <tr><td colSpan={3} className="text-center text-muted py-3">Клиентов пока нет</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
