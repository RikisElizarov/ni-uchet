import { useEffect, useState } from "react";
import api from "../api";

type Summary = {
  days: number;
  total_events: number;
  by_action: Record<string, number>;
};

type EventRow = {
  id: number;
  user_id: number;
  username: string;
  action: string;
  entity_type: string;
  entity_id: number | null;
  details: string;
  created_at: string;
};

export default function StatsPage() {
  const [days, setDays] = useState(7);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    try {
      const [sRes, eRes] = await Promise.all([
        api.get<Summary>(`/stats/summary?days=${days}`),
        api.get<EventRow[]>(`/stats/events?limit=50`),
      ]);
      setSummary(sRes.data);
      setEvents(eRes.data);
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Не удалось загрузить статистику"));
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const actions = summary ? Object.entries(summary.by_action).sort((a, b) => b[1] - a[1]) : [];

  return (
    <div className="card p-3">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h5 className="m-0">Статистика</h5>
        <button className="btn btn-outline-primary btn-sm" onClick={load}>
          Обновить
        </button>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="row g-2 mb-3">
        <div className="col-md-4">
          <label className="form-label">Период (дней)</label>
          <input
            className="form-control"
            type="number"
            min={1}
            max={365}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          />
        </div>

        <div className="col-md-8">
          <label className="form-label">Всего событий за период</label>
          <div className="form-control" style={{ background: "#fff" }}>
            {summary ? summary.total_events : "—"}
          </div>
        </div>
      </div>

      <h6>События по типам (actions)</h6>
      <div className="table-responsive mb-3">
        <table className="table table-sm table-bordered align-middle">
          <thead>
            <tr>
              <th>Action</th>
              <th style={{ width: 120 }}>Кол-во</th>
            </tr>
          </thead>
          <tbody>
            {actions.map(([k, v]) => (
              <tr key={k}>
                <td>{k}</td>
                <td>{v}</td>
              </tr>
            ))}
            {summary && actions.length === 0 && (
              <tr>
                <td colSpan={2} className="text-center text-muted py-3">
                  Событий нет
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <h6>Последние события</h6>
      <div className="table-responsive">
        <table className="table table-sm table-bordered align-middle">
          <thead>
            <tr>
              <th>ID</th>
              <th>Пользователь</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Details</th>
              <th>Время</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id}>
                <td>{e.id}</td>
                <td>{e.username}</td>
                <td>{e.action}</td>
                <td>
                  {e.entity_type}
                  {e.entity_id !== null ? ` #${e.entity_id}` : ""}
                </td>
                <td>{e.details}</td>
                <td>{new Date(e.created_at).toLocaleString()}</td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-muted py-3">
                  Пока пусто
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
