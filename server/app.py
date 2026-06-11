from flask import Flask, send_from_directory, jsonify, request, session
from flask_cors import CORS
import sqlite3
import hashlib
import os
import sys

# Add server directory to path
sys.path.insert(0, os.path.dirname(__file__))

from db import init_db, get_db

app = Flask(__name__, static_folder='../public', static_url_path='')
app.secret_key = 'chilli_lime_secret_key_2024'
CORS(app, supports_credentials=True)

# Initialize database only once (not in reloader child process)
import os as _os
if _os.environ.get('WERKZEUG_RUN_MAIN') != 'true':
    init_db()

# ─────────────────────────────────────────────────────────────────────────────
# Serve static HTML pages
# ─────────────────────────────────────────────────────────────────────────────

@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/<path:path>')
def static_files(path):
    full_path = os.path.join(app.static_folder, path)
    if os.path.isfile(full_path):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, 'index.html')

# ─────────────────────────────────────────────────────────────────────────────
# Auth Routes
# ─────────────────────────────────────────────────────────────────────────────

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json()
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    phone = data.get('phone', '').strip()
    password = data.get('password', '')

    if not name or not email or not password:
        return jsonify({'error': 'Name, email, and password are required'}), 400

    password_hash = hashlib.sha256(password.encode()).hexdigest()

    try:
        conn = get_db()
        conn.execute(
            "INSERT INTO users (name, email, phone, password_hash) VALUES (?, ?, ?, ?)",
            (name, email, phone, password_hash)
        )
        conn.commit()
        user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        session['user_id'] = user['id']
        session['user_role'] = user['role']
        conn.close()
        return jsonify({
            'success': True,
            'user': {
                'id': user['id'],
                'name': user['name'],
                'email': user['email'],
                'role': user['role']
            }
        })
    except sqlite3.IntegrityError:
        return jsonify({'error': 'Email already registered'}), 409

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    password_hash = hashlib.sha256(password.encode()).hexdigest()

    conn = get_db()
    user = conn.execute(
        "SELECT * FROM users WHERE email = ? AND password_hash = ?",
        (email, password_hash)
    ).fetchone()
    conn.close()

    if not user:
        return jsonify({'error': 'Invalid email or password'}), 401

    session['user_id'] = user['id']
    session['user_role'] = user['role']

    return jsonify({
        'success': True,
        'user': {
            'id': user['id'],
            'name': user['name'],
            'email': user['email'],
            'role': user['role']
        }
    })

@app.route('/api/auth/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'success': True})

@app.route('/api/auth/me', methods=['GET'])
def me():
    if 'user_id' not in session:
        return jsonify({'user': None})
    conn = get_db()
    user = conn.execute("SELECT id, name, email, phone, role FROM users WHERE id = ?",
                        (session['user_id'],)).fetchone()
    conn.close()
    if not user:
        return jsonify({'user': None})
    return jsonify({'user': dict(user)})

# ─────────────────────────────────────────────────────────────────────────────
# Menu Routes
# ─────────────────────────────────────────────────────────────────────────────

@app.route('/api/menu', methods=['GET'])
def get_menu():
    conn = get_db()
    items = conn.execute(
        "SELECT * FROM menu_items WHERE is_available = 1 ORDER BY category, name"
    ).fetchall()
    conn.close()
    return jsonify([dict(i) for i in items])

@app.route('/api/menu/admin', methods=['GET'])
def get_menu_admin():
    if session.get('user_role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    conn = get_db()
    items = conn.execute("SELECT * FROM menu_items ORDER BY category, name").fetchall()
    conn.close()
    return jsonify([dict(i) for i in items])

@app.route('/api/menu', methods=['POST'])
def add_menu_item():
    if session.get('user_role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    data = request.get_json()
    conn = get_db()
    conn.execute('''INSERT INTO menu_items 
                   (name, category, type, description, price, image_url, is_bestseller, is_available, spice_level)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)''',
                 (data['name'], data['category'], data['type'], data.get('description', ''),
                  data['price'], data.get('image_url', ''), data.get('is_bestseller', 0),
                  data.get('is_available', 1), data.get('spice_level', 'medium')))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/menu/<int:item_id>', methods=['PUT'])
def update_menu_item(item_id):
    if session.get('user_role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    data = request.get_json()
    conn = get_db()
    conn.execute('''UPDATE menu_items SET
                   name=?, category=?, type=?, description=?, price=?,
                   is_bestseller=?, is_available=?, spice_level=?
                   WHERE id=?''',
                 (data['name'], data['category'], data['type'], data.get('description', ''),
                  data['price'], data.get('is_bestseller', 0), data.get('is_available', 1),
                  data.get('spice_level', 'medium'), item_id))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/menu/<int:item_id>', methods=['DELETE'])
def delete_menu_item(item_id):
    if session.get('user_role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    conn = get_db()
    conn.execute("DELETE FROM menu_items WHERE id = ?", (item_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

# ─────────────────────────────────────────────────────────────────────────────
# Reservation Routes
# ─────────────────────────────────────────────────────────────────────────────

@app.route('/api/reservations', methods=['POST'])
def create_reservation():
    data = request.get_json()
    required = ['name', 'phone', 'date', 'time_slot', 'guests']
    for field in required:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400

    user_id = session.get('user_id')
    conn = get_db()
    cursor = conn.execute('''INSERT INTO reservations
                            (user_id, name, phone, email, date, time_slot, guests,
                             seating, occasion, special_request)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
                          (user_id, data['name'], data['phone'], data.get('email', ''),
                           data['date'], data['time_slot'], data['guests'],
                           data.get('seating', 'indoor'), data.get('occasion', ''),
                           data.get('special_request', '')))
    reservation_id = cursor.lastrowid
    conn.commit()

    res = conn.execute("SELECT * FROM reservations WHERE id = ?", (reservation_id,)).fetchone()
    conn.close()
    return jsonify({'success': True, 'reservation': dict(res)})

@app.route('/api/reservations', methods=['GET'])
def get_reservations():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401

    conn = get_db()
    if session.get('user_role') == 'admin':
        reservations = conn.execute(
            "SELECT * FROM reservations ORDER BY date DESC, time_slot"
        ).fetchall()
    else:
        reservations = conn.execute(
            "SELECT * FROM reservations WHERE user_id = ? ORDER BY date DESC, time_slot",
            (session['user_id'],)
        ).fetchall()
    conn.close()
    return jsonify([dict(r) for r in reservations])

@app.route('/api/reservations/<int:res_id>', methods=['PUT'])
def update_reservation(res_id):
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    data = request.get_json()

    conn = get_db()
    if session.get('user_role') == 'admin':
        conn.execute("UPDATE reservations SET status = ? WHERE id = ?",
                     (data['status'], res_id))
    else:
        # Customer can only cancel their own reservation
        conn.execute("UPDATE reservations SET status = 'cancelled' WHERE id = ? AND user_id = ?",
                     (res_id, session['user_id']))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

# ─────────────────────────────────────────────────────────────────────────────
# Favourites Routes
# ─────────────────────────────────────────────────────────────────────────────

@app.route('/api/favourites', methods=['GET'])
def get_favourites():
    if 'user_id' not in session:
        return jsonify([])
    conn = get_db()
    items = conn.execute('''
        SELECT m.* FROM menu_items m
        JOIN favourites f ON m.id = f.menu_item_id
        WHERE f.user_id = ?
    ''', (session['user_id'],)).fetchall()
    conn.close()
    return jsonify([dict(i) for i in items])

@app.route('/api/favourites/<int:item_id>', methods=['POST'])
def toggle_favourite(item_id):
    if 'user_id' not in session:
        return jsonify({'error': 'Login required'}), 401
    conn = get_db()
    existing = conn.execute(
        "SELECT id FROM favourites WHERE user_id = ? AND menu_item_id = ?",
        (session['user_id'], item_id)
    ).fetchone()
    if existing:
        conn.execute("DELETE FROM favourites WHERE user_id = ? AND menu_item_id = ?",
                     (session['user_id'], item_id))
        conn.commit()
        conn.close()
        return jsonify({'success': True, 'action': 'removed'})
    else:
        conn.execute("INSERT INTO favourites (user_id, menu_item_id) VALUES (?, ?)",
                     (session['user_id'], item_id))
        conn.commit()
        conn.close()
        return jsonify({'success': True, 'action': 'added'})


# ─────────────────────────────────────────────────────────────────────────────
# Review Routes — QR table reviews
# ─────────────────────────────────────────────────────────────────────────────

def _clean_text(value, max_len=600):
    return str(value or '').strip()[:max_len]

def _rating(value):
    try:
        value = int(value)
    except (TypeError, ValueError):
        value = 5
    return max(1, min(5, value))

@app.route('/api/reviews', methods=['GET'])
def get_public_reviews():
    conn = get_db()
    reviews = conn.execute('''
        SELECT id, name, table_number, food_rating, service_rating, ambience_rating,
               cleanliness_rating, overall_rating, review_text, created_at
        FROM reviews
        WHERE status = 'approved'
        ORDER BY created_at DESC, id DESC
        LIMIT 12
    ''').fetchall()
    conn.close()
    return jsonify([dict(r) for r in reviews])

@app.route('/api/reviews', methods=['POST'])
def submit_review():
    data = request.get_json() or {}

    name = _clean_text(data.get('name'), 80) or 'Guest'
    contact = _clean_text(data.get('contact'), 100)
    table_number = _clean_text(data.get('table_number'), 20)
    review_text = _clean_text(data.get('review_text'), 600)

    if len(review_text) < 5:
        return jsonify({'error': 'Please write a short review before submitting.'}), 400

    conn = get_db()
    cursor = conn.execute('''
        INSERT INTO reviews
        (name, contact, table_number, food_rating, service_rating, ambience_rating,
         cleanliness_rating, overall_rating, review_text, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (
        name,
        contact,
        table_number,
        _rating(data.get('food_rating')),
        _rating(data.get('service_rating')),
        _rating(data.get('ambience_rating')),
        _rating(data.get('cleanliness_rating')),
        _rating(data.get('overall_rating')),
        review_text,
        'approved'
    ))
    conn.commit()
    review = conn.execute('SELECT * FROM reviews WHERE id = ?', (cursor.lastrowid,)).fetchone()
    conn.close()

    return jsonify({'success': True, 'review': dict(review)}), 201

@app.route('/api/reviews/admin', methods=['GET'])
def get_reviews_admin():
    if session.get('user_role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403

    conn = get_db()
    reviews = conn.execute('SELECT * FROM reviews ORDER BY created_at DESC, id DESC').fetchall()
    conn.close()
    return jsonify([dict(r) for r in reviews])

@app.route('/api/reviews/<int:review_id>', methods=['PUT'])
def update_review_status(review_id):
    if session.get('user_role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403

    data = request.get_json() or {}
    status = data.get('status', 'approved')
    if status not in ['approved', 'hidden']:
        return jsonify({'error': 'Invalid status'}), 400

    conn = get_db()
    conn.execute('UPDATE reviews SET status = ? WHERE id = ?', (status, review_id))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

# ─────────────────────────────────────────────────────────────────────────────
# Contact Routes
# ─────────────────────────────────────────────────────────────────────────────

@app.route('/api/contact', methods=['POST'])
def submit_contact():
    data = request.get_json()
    if not data.get('name') or not data.get('message'):
        return jsonify({'error': 'Name and message are required'}), 400

    conn = get_db()
    conn.execute('''INSERT INTO contact_messages (name, email, phone, issue_type, message)
                   VALUES (?, ?, ?, ?, ?)''',
                 (data['name'], data.get('email', ''), data.get('phone', ''),
                  data.get('issue_type', 'general'), data['message']))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'message': 'Your message has been received!'})

@app.route('/api/contact', methods=['GET'])
def get_messages():
    if session.get('user_role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    conn = get_db()
    messages = conn.execute(
        "SELECT * FROM contact_messages ORDER BY created_at DESC"
    ).fetchall()
    conn.close()
    return jsonify([dict(m) for m in messages])

@app.route('/api/contact/<int:msg_id>', methods=['PUT'])
def update_message_status(msg_id):
    if session.get('user_role') != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    data = request.get_json()
    conn = get_db()
    conn.execute("UPDATE contact_messages SET status = ? WHERE id = ?",
                 (data['status'], msg_id))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

# ─────────────────────────────────────────────────────────────────────────────
# Run Server
# ─────────────────────────────────────────────────────────────────────────────

if __name__ == '__main__':
    import sys
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    print("Chilli Lime Restaurant Server starting...")
    print("Visit: http://localhost:5000")
    print("Admin login: admin@chillilime.in / admin123")
    app.run(debug=False, host='0.0.0.0', port=5000, use_reloader=False, threaded=True)
