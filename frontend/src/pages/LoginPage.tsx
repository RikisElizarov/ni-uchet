import { useState } from "react";
import api from "../api";
import { setMe, setToken } from "../auth";

export default function LoginPage({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("1234");
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    try {
      if (mode === "register") {
        await api.post("/auth/register", { username, password });
      }
      const loginRes = await api.post("/auth/login", { username, password });
      setToken(loginRes.data.token);

      const meRes = await api.get("/auth/me");
      setMe(meRes.data);

      onDone();
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Ошибка авторизации"));
    }
  }

  return (
    <div className="card p-3">
      <h5 className="mb-3">Вход / Регистрация</h5>

      <div className="d-flex gap-2 mb-3">
        <button className={mode === "login" ? "btn btn-primary btn-sm" : "btn btn-outline-primary btn-sm"} onClick={() => setMode("login")}>
          Вход
        </button>
        <button className={mode === "register" ? "btn btn-primary btn-sm" : "btn btn-outline-primary btn-sm"} onClick={() => setMode("register")}>
          Регистрация
        </button>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="row g-2 mb-3">
        <div className="col-md-6">
          <label className="form-label">Логин</label>
          <input className="form-control" value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="col-md-6">
          <label className="form-label">Пароль</label>
          <input className="form-control" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
      </div>

      <button className="btn btn-success" onClick={submit} disabled={username.trim().length < 3 || password.trim().length < 3}>
        {mode === "login" ? "Войти" : "Зарегистрироваться и войти"}
      </button>

      <div className="text-muted mt-3" style={{ fontSize: 13 }}>
        Первый зарегистрированный пользователь станет <b>admin</b>.
      </div>
    </div>
  );
}
