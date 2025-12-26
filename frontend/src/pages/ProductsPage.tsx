import { useEffect, useState } from "react";
import api from "../api";
import { isAdmin } from "../auth";

type Product = {
  id: number;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  price: number;
};

export default function ProductsPage() {
  const admin = isAdmin();

  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  // создание
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [quantity, setQuantity] = useState<number>(0);
  const [price, setPrice] = useState<number>(0);

  // редактирование
  const [editId, setEditId] = useState<number | null>(null);
  const [editSku, setEditSku] = useState("");
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editQuantity, setEditQuantity] = useState<number>(0);
  const [editPrice, setEditPrice] = useState<number>(0);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get<Product[]>("/products");
      setItems(res.data);
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Не удалось загрузить товары"));
    } finally {
      setLoading(false);
    }
  }

  async function createProduct() {
    if (!admin) return;
    setError("");
    try {
      await api.post("/products", { sku, name, category, quantity: Number(quantity), price: Number(price) });
      setSku(""); setName(""); setCategory(""); setQuantity(0); setPrice(0);
      await load();
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Ошибка добавления товара"));
    }
  }

  function startEdit(p: Product) {
    setEditId(p.id);
    setEditSku(p.sku);
    setEditName(p.name);
    setEditCategory(p.category);
    setEditQuantity(p.quantity);
    setEditPrice(p.price);
  }

  function cancelEdit() {
    setEditId(null);
  }

  async function saveEdit(id: number) {
    if (!admin) return;
    setError("");
    try {
      await api.put(`/products/${id}`, {
        sku: editSku, name: editName, category: editCategory,
        quantity: Number(editQuantity), price: Number(editPrice),
      });
      setEditId(null);
      await load();
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Ошибка редактирования товара"));
    }
  }

  async function removeProduct(id: number) {
    if (!admin) return;
    if (!window.confirm("Удалить товар?")) return;
    setError("");
    try {
      await api.delete(`/products/${id}`);
      await load();
    } catch (e: any) {
      setError(String(e?.response?.data?.detail || "Ошибка удаления товара"));
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="card p-3">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h5 className="m-0">Товары</h5>
        <button className="btn btn-outline-primary btn-sm" onClick={load} disabled={loading}>Обновить</button>
      </div>

      {!admin && <div className="alert alert-info py-2">Вы вошли как user: управление товарами недоступно.</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}

      {admin && (
        <>
          <div className="row g-2 mb-3">
            <div className="col-md-2"><input className="form-control" placeholder="SKU" value={sku} onChange={(e) => setSku(e.target.value)} /></div>
            <div className="col-md-3"><input className="form-control" placeholder="Название" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="col-md-3"><input className="form-control" placeholder="Категория" value={category} onChange={(e) => setCategory(e.target.value)} /></div>
            <div className="col-md-2"><input className="form-control" type="number" placeholder="Кол-во" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} /></div>
            <div className="col-md-2"><input className="form-control" type="number" placeholder="Цена" value={price} onChange={(e) => setPrice(Number(e.target.value))} /></div>
          </div>
          <button className="btn btn-primary mb-3" onClick={createProduct} disabled={!sku || !name || !category}>Добавить товар</button>
        </>
      )}

      <div className="table-responsive">
        <table className="table table-sm table-bordered align-middle">
          <thead>
            <tr>
              <th>ID</th><th>SKU</th><th>Название</th><th>Категория</th><th>Кол-во</th><th>Цена</th>
              <th style={{ width: 220 }}>Действия</th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => {
              const editing = admin && editId === p.id;
              return (
                <tr key={p.id}>
                  <td>{p.id}</td>

                  <td>{editing ? <input className="form-control form-control-sm" value={editSku} onChange={(e) => setEditSku(e.target.value)} /> : p.sku}</td>
                  <td>{editing ? <input className="form-control form-control-sm" value={editName} onChange={(e) => setEditName(e.target.value)} /> : p.name}</td>
                  <td>{editing ? <input className="form-control form-control-sm" value={editCategory} onChange={(e) => setEditCategory(e.target.value)} /> : p.category}</td>
                  <td>{editing ? <input className="form-control form-control-sm" type="number" value={editQuantity} onChange={(e) => setEditQuantity(Number(e.target.value))} /> : p.quantity}</td>
                  <td>{editing ? <input className="form-control form-control-sm" type="number" value={editPrice} onChange={(e) => setEditPrice(Number(e.target.value))} /> : p.price}</td>

                  <td>
                    {admin ? (
                      editing ? (
                        <div className="d-flex gap-2">
                          <button className="btn btn-success btn-sm" onClick={() => saveEdit(p.id)}>Сохранить</button>
                          <button className="btn btn-outline-secondary btn-sm" onClick={cancelEdit}>Отмена</button>
                        </div>
                      ) : (
                        <div className="d-flex gap-2">
                          <button className="btn btn-outline-primary btn-sm" onClick={() => startEdit(p)}>Редактировать</button>
                          <button className="btn btn-outline-danger btn-sm" onClick={() => removeProduct(p.id)}>Удалить</button>
                        </div>
                      )
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                </tr>
              );
            })}

            {!loading && items.length === 0 && (
              <tr><td colSpan={7} className="text-center text-muted py-3">Товаров пока нет</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {loading && <div className="text-muted">Загрузка...</div>}
    </div>
  );
}
