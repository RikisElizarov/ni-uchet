from pathlib import Path
from typing import List
from datetime import datetime, timedelta
import hashlib
import uuid

from fastapi import FastAPI, Depends, HTTPException, Header, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func
from sqlalchemy.orm import Session

from .database import Base, engine, SessionLocal
from .models import Product, Order, OrderItem, User, AuthToken, Client, EventLog
from .schemas import (
    ProductCreate, ProductOut,
    ClientCreate, ClientOut,
    OrderCreate, OrderOut,
    StatusUpdate,
    UserCreate, UserOut,
    LoginRequest, TokenOut, MeOut,
    EventOut, StatsSummaryOut
)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="ООО НИ — УЧЁТ (MVP)")

PROJECT_DIR = Path(__file__).resolve().parents[2]
FRONTEND_DIST = PROJECT_DIR / "frontend" / "dist"


# --- helpers ---
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def log_event(db: Session, user: User, action: str, entity_type: str, entity_id: int | None = None, details: str = ""):
    try:
        db.add(EventLog(
            user_id=user.id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details or "",
        ))
        db.commit()
    except Exception:
        db.rollback()


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def get_current_user(
    x_token: str = Header(None, alias="X-Token"),
    db: Session = Depends(get_db),
) -> User:
    if not x_token:
        raise HTTPException(status_code=401, detail="Нет токена. Передай заголовок X-Token")

    t = db.query(AuthToken).filter(AuthToken.token == x_token).first()
    if not t:
        raise HTTPException(status_code=401, detail="Неверный токен")

    if t.expires_at < datetime.utcnow():
        db.delete(t)
        db.commit()
        raise HTTPException(status_code=401, detail="Токен просрочен")

    user = db.query(User).filter(User.id == t.user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="Пользователь не найден")

    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Доступ только для admin")
    return user


# --- SPA / assets / SEO files ---
def _send_dist_file(filename: str):
    fp = FRONTEND_DIST / filename
    if not fp.exists():
        raise HTTPException(status_code=404, detail=f"{filename} not found (build frontend first)")
    return FileResponse(fp)

@app.get("/robots.txt", include_in_schema=False)
def robots_root():
    return _send_dist_file("robots.txt")

@app.get("/sitemap.xml", include_in_schema=False)
def sitemap_root():
    return _send_dist_file("sitemap.xml")

@app.get("/app/robots.txt", include_in_schema=False)
def robots_app():
    return _send_dist_file("robots.txt")

@app.get("/app/sitemap.xml", include_in_schema=False)
def sitemap_app():
    return _send_dist_file("sitemap.xml")

if (FRONTEND_DIST / "assets").exists():
    app.mount("/app/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")

@app.get("/app", include_in_schema=False)
def spa_root():
    return FileResponse(FRONTEND_DIST / "index.html")

@app.get("/app/{path:path}", include_in_schema=False)
def spa(path: str):
    return FileResponse(FRONTEND_DIST / "index.html")


@app.get("/")
def root():
    return {"status": "ok"}


# ---------------- AUTH ----------------
@app.post("/auth/register", response_model=UserOut)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    exists = db.query(User).filter(User.username == payload.username).first()
    if exists:
        raise HTTPException(status_code=400, detail="Пользователь уже существует")

    users_count = db.query(func.count(User.id)).scalar() or 0
    role = "admin" if users_count == 0 else "user"

    u = User(username=payload.username, password_hash=_hash_password(payload.password), role=role)
    db.add(u)
    db.commit()
    db.refresh(u)

    log_event(db, u, "register", "auth", u.id, f"Создан пользователь {u.username} ({u.role})")
    return u


@app.post("/auth/login", response_model=TokenOut)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == payload.username).first()
    if not user or user.password_hash != _hash_password(payload.password):
        raise HTTPException(status_code=400, detail="Неверный логин или пароль")

    token_value = uuid.uuid4().hex
    expires = datetime.utcnow() + timedelta(days=7)

    db.add(AuthToken(token=token_value, user_id=user.id, expires_at=expires))
    db.commit()

    log_event(db, user, "login", "auth", user.id, "Вход в систему")
    return {"token": token_value, "token_type": "x-token"}


@app.post("/auth/logout")
def logout(
    current: User = Depends(get_current_user),
    x_token: str = Header(None, alias="X-Token"),
    db: Session = Depends(get_db),
):
    t = db.query(AuthToken).filter(AuthToken.token == x_token).first()
    if t:
        db.delete(t)
        db.commit()

    log_event(db, current, "logout", "auth", current.id, "Выход из системы")
    return {"ok": True}


@app.get("/auth/me", response_model=MeOut)
def me(current: User = Depends(get_current_user)):
    return {"id": current.id, "username": current.username, "role": current.role}


# ---------------- CLIENTS ----------------
@app.get("/clients", response_model=List[ClientOut])
def list_clients(db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    return db.query(Client).order_by(Client.name.asc()).all()

@app.post("/clients", response_model=ClientOut)
def create_client(payload: ClientCreate, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    name = payload.name.strip()
    if len(name) < 2:
        raise HTTPException(status_code=400, detail="Слишком короткое имя клиента")

    exists = db.query(Client).filter(Client.name == name).first()
    if exists:
        raise HTTPException(status_code=400, detail="Клиент уже существует")

    c = Client(name=name)
    db.add(c)
    db.commit()
    db.refresh(c)

    log_event(db, current, "create_client", "client", c.id, f"Клиент: {c.name}")
    return c

@app.delete("/clients/{client_id}")
def delete_client(client_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    c = db.query(Client).filter(Client.id == client_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Клиент не найден")

    used = db.query(Order).filter(Order.customer == c.name).first()
    if used:
        raise HTTPException(status_code=400, detail="Нельзя удалить клиента: есть заказы с этим клиентом")

    name = c.name
    db.delete(c)
    db.commit()

    log_event(db, admin, "delete_client", "client", client_id, f"Клиент: {name}")
    return {"ok": True}


# ---------------- PRODUCTS ----------------
@app.get("/products", response_model=List[ProductOut])
def list_products(db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    return db.query(Product).order_by(Product.id.desc()).all()

@app.post("/products", response_model=ProductOut)
def create_product(payload: ProductCreate, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    exists = db.query(Product).filter(Product.sku == payload.sku).first()
    if exists:
        raise HTTPException(status_code=400, detail="Артикул уже существует")

    p = Product(**payload.model_dump())
    db.add(p)
    db.commit()
    db.refresh(p)

    log_event(db, admin, "create_product", "product", p.id, f"{p.sku} — {p.name}")
    return p

@app.put("/products/{product_id}", response_model=ProductOut)
def update_product(product_id: int, payload: ProductCreate, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    p = db.query(Product).filter(Product.id == product_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Товар не найден")

    if p.sku != payload.sku:
        exists = db.query(Product).filter(Product.sku == payload.sku).first()
        if exists:
            raise HTTPException(status_code=400, detail="Артикул уже существует")

    for k, v in payload.model_dump().items():
        setattr(p, k, v)

    db.commit()
    db.refresh(p)

    log_event(db, admin, "update_product", "product", p.id, f"{p.sku} — {p.name}")
    return p

@app.delete("/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    p = db.query(Product).filter(Product.id == product_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Товар не найден")

    used = db.query(OrderItem).filter(OrderItem.product_id == product_id).first()
    if used:
        raise HTTPException(status_code=400, detail="Нельзя удалить товар: он используется в заказах")

    name = f"{p.sku} — {p.name}"
    db.delete(p)
    db.commit()

    log_event(db, admin, "delete_product", "product", product_id, name)
    return {"ok": True}


# ---------------- ORDERS ----------------
VALID_STATUSES = ["Новый", "В обработке", "Выполнен"]

@app.get("/orders", response_model=List[OrderOut])
def list_orders(db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    q = db.query(Order)
    if current.role != "admin":
        q = q.filter(Order.created_by_user_id == current.id)
    return q.order_by(Order.id.desc()).all()

@app.post("/orders", response_model=OrderOut)
def create_order(payload: OrderCreate, db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    if not payload.items:
        raise HTTPException(status_code=400, detail="Добавьте товары в заказ")

    customer = payload.customer.strip()
    if not customer:
        raise HTTPException(status_code=400, detail="Выберите клиента")

    total = 0.0
    prepared = []

    for item in payload.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Товар id={item.product_id} не найден")

        if item.quantity > product.quantity:
            raise HTTPException(status_code=400, detail=f"Недостаточно на складе для '{product.name}'. В наличии: {product.quantity}")

        line_total = float(product.price) * int(item.quantity)
        total += line_total
        prepared.append((product, int(item.quantity), float(product.price), float(line_total)))

    order = Order(
        customer=customer,
        status="Новый",
        total_amount=float(total),
        created_by_user_id=current.id,
    )
    db.add(order)
    db.flush()

    for product, qty, price_at_order, line_total in prepared:
        product.quantity -= qty
        db.add(OrderItem(
            order_id=order.id,
            product_id=product.id,
            quantity=qty,
            price_at_order=price_at_order,
            line_total=line_total,
        ))

    db.commit()
    db.refresh(order)

    log_event(db, current, "create_order", "order", order.id, f"Клиент: {order.customer}, сумма: {order.total_amount}")
    return order

@app.patch("/orders/{order_id}/status", response_model=OrderOut)
def update_order_status(order_id: int, payload: StatusUpdate, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    if payload.status not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail="Некорректный статус")

    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")

    order.status = payload.status
    db.commit()
    db.refresh(order)

    log_event(db, admin, "update_order_status", "order", order.id, f"Статус: {order.status}")
    return order


# ---------------- DASHBOARD (admin only) ----------------
@app.get("/dashboard")
def dashboard(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    total_qty = db.query(func.coalesce(func.sum(Product.quantity), 0)).scalar()
    active_orders = db.query(Order).filter(Order.status != "Выполнен").count()
    low_stock = db.query(Product).filter(Product.quantity <= 5).all()

    return {
        "total_products_quantity": int(total_qty),
        "active_orders_count": int(active_orders),
        "low_stock": [{"id": p.id, "sku": p.sku, "name": p.name, "quantity": p.quantity} for p in low_stock],
    }


# ---------------- STATS (admin only) ----------------
@app.get("/stats/summary", response_model=StatsSummaryOut)
def stats_summary(
    days: int = Query(7, ge=1, le=365),
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    since = datetime.utcnow() - timedelta(days=days)

    total = db.query(func.count(EventLog.id)).filter(EventLog.created_at >= since).scalar() or 0

    rows = (
        db.query(EventLog.action, func.count(EventLog.id))
        .filter(EventLog.created_at >= since)
        .group_by(EventLog.action)
        .all()
    )
    by_action = {a: int(c) for a, c in rows}

    return {"days": days, "total_events": int(total), "by_action": by_action}


@app.get("/stats/events", response_model=List[EventOut])
def stats_events(
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    rows = (
        db.query(EventLog, User)
        .join(User, User.id == EventLog.user_id)
        .order_by(EventLog.id.desc())
        .limit(limit)
        .all()
    )

    out: List[EventOut] = []
    for e, u in rows:
        out.append({
            "id": e.id,
            "user_id": e.user_id,
            "username": u.username,
            "action": e.action,
            "entity_type": e.entity_type,
            "entity_id": e.entity_id,
            "details": e.details or "",
            "created_at": e.created_at,
        })
    return out
