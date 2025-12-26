from pathlib import Path
import sqlite3

# корень проекта ni-uchet
PROJECT_DIR = Path(__file__).resolve().parents[1]
DB_PATH = PROJECT_DIR / "uchet.db"

def main():
    print("DB:", DB_PATH)

    if not DB_PATH.exists():
        print("DB not found:", DB_PATH)
        return

    con = sqlite3.connect(str(DB_PATH))
    cur = con.cursor()

    # есть ли таблица orders
    cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='orders'")
    if cur.fetchone() is None:
        print("Table 'orders' not found. Nothing to migrate.")
        con.close()
        return

    # есть ли колонка created_by_user_id
    cur.execute("PRAGMA table_info(orders)")
    cols = [row[1] for row in cur.fetchall()]
    if "created_by_user_id" in cols:
        print("Column created_by_user_id already exists. OK.")
        con.close()
        return

    # найдём admin_id (если есть), иначе первого пользователя
    admin_id = 1
    try:
        cur.execute("SELECT id FROM users WHERE role='admin' ORDER BY id LIMIT 1")
        row = cur.fetchone()
        if row:
            admin_id = int(row[0])
        else:
            cur.execute("SELECT id FROM users ORDER BY id LIMIT 1")
            row2 = cur.fetchone()
            if row2:
                admin_id = int(row2[0])
    except Exception:
        admin_id = 1

    # SQLite: добавляем колонку с DEFAULT, иначе NOT NULL не даст
    cur.execute(
        f"ALTER TABLE orders ADD COLUMN created_by_user_id INTEGER NOT NULL DEFAULT {admin_id}"
    )

    # проставим владельца всем старым заказам
    cur.execute(
        f"UPDATE orders SET created_by_user_id = {admin_id} "
        f"WHERE created_by_user_id IS NULL OR created_by_user_id = 0"
    )

    con.commit()
    con.close()
    print("Migration done. created_by_user_id added. default =", admin_id)

if __name__ == "__main__":
    main()
