/* ═══════════════════════════════════════════════════════════════════════════
   LOGIN / ACCOUNT PAGE JS
═══════════════════════════════════════════════════════════════════════════ */

// ─── Tab Switching ─────────────────────────────────────────────────────────

function switchTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
  document.getElementById(`tab-${tab}`).classList.add('active');
  document.getElementById(`${tab}-form`).classList.add('active');
}

function togglePwd(fieldId, btn) {
  const input = document.getElementById(fieldId);
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈';
  } else {
    input.type = 'password';
    btn.textContent = '👁️';
  }
}

// ─── Show / Hide sections ─────────────────────────────────────────────────

function showAuth() {
  document.getElementById('auth-section').style.display = 'flex';
  document.getElementById('dashboard-section').style.display = 'none';
}

function showDashboard(user) {
  document.getElementById('auth-section').style.display = 'none';
  document.getElementById('dashboard-section').style.display = 'block';
  document.getElementById('dash-user-name').textContent = user.name;
  document.getElementById('dash-user-email').textContent = user.email;

  // Show admin tabs if admin
  if (user.role === 'admin') {
    document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'block');
  }

  loadBookings();
  loadFavouritesPanel();
}

// ─── Dashboard Tab Switching ──────────────────────────────────────────────

function switchDashTab(tab) {
  document.querySelectorAll('.dash-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.dash-panel').forEach(p => p.classList.remove('active'));

  const tabMap = {
    'bookings':    'panel-bookings',
    'favourites':  'panel-favourites',
    'admin-menu':  'panel-admin-menu',
    'admin-res':   'panel-admin-res',
    'admin-msgs':  'panel-admin-msgs',
  };

  const panelId = tabMap[tab];
  if (panelId) {
    document.getElementById(panelId).classList.add('active');

    // Lazy load admin panels
    if (tab === 'admin-menu') loadAdminMenu();
    if (tab === 'admin-res')  loadAdminReservations();
    if (tab === 'admin-msgs') loadAdminMessages();
  }

  // Mark active tab
  const allTabs = document.querySelectorAll('.dash-tab');
  const tabOrder = ['bookings', 'favourites', 'admin-menu', 'admin-res', 'admin-msgs'];
  const idx = tabOrder.indexOf(tab);
  if (allTabs[idx]) allTabs[idx].classList.add('active');
  else allTabs[0].classList.add('active');
}

// ─── Load Customer Bookings ───────────────────────────────────────────────

async function loadBookings() {
  const content = document.getElementById('bookings-content');
  content.innerHTML = '<div class="spinner"></div>';

  const reservations = await apiGet('/api/reservations') || [];

  if (reservations.length === 0) {
    content.innerHTML = `
      <div style="text-align:center; padding:var(--space-3xl); color:var(--text-muted);">
        <div style="font-size:3rem; margin-bottom:1rem;">📅</div>
        <h3 style="margin-bottom:0.5rem;">No reservations yet</h3>
        <p>Book your first table and enjoy a fine dining experience!</p>
        <a href="/reservation.html" class="btn btn-primary btn-sm" style="margin-top:1.5rem;">Reserve Now</a>
      </div>`;
    return;
  }

  content.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>Booking ID</th>
          <th>Date</th>
          <th>Time</th>
          <th>Guests</th>
          <th>Occasion</th>
          <th>Seating</th>
          <th>Status</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        ${reservations.map(r => `
          <tr>
            <td><strong>#${String(r.id).padStart(4,'0')}</strong></td>
            <td>${formatDate(r.date)}</td>
            <td>${formatTime(r.time_slot)}</td>
            <td>👥 ${r.guests}</td>
            <td>${r.occasion || '—'}</td>
            <td>${r.seating === 'indoor' ? '🏠 Indoor' : '🌿 Outdoor'}</td>
            <td><span class="badge badge-${r.status}">${r.status}</span></td>
            <td>
              ${r.status === 'pending' || r.status === 'confirmed'
                ? `<button class="btn btn-outline btn-sm" onclick="cancelReservation(${r.id})">Cancel</button>`
                : '—'}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;
}

async function cancelReservation(id) {
  if (!confirm('Cancel this reservation?')) return;
  const res = await apiPut(`/api/reservations/${id}`, { status: 'cancelled' });
  if (res.success) {
    showToast('Reservation cancelled', 'info');
    loadBookings();
  } else {
    showToast('Failed to cancel', 'error');
  }
}

// ─── Load Favourites Panel ────────────────────────────────────────────────

async function loadFavouritesPanel() {
  const content = document.getElementById('favourites-content');
  content.innerHTML = '<div class="spinner"></div>';

  const items = await apiGet('/api/favourites') || [];

  if (items.length === 0) {
    content.innerHTML = `
      <div style="text-align:center; padding:var(--space-3xl); color:var(--text-muted);">
        <div style="font-size:3rem; margin-bottom:1rem;">❤️</div>
        <h3>No favourites yet</h3>
        <p>Browse the menu and save dishes you love!</p>
        <a href="/#menu-section" class="btn btn-outline btn-sm" style="margin-top:1.5rem;">Browse Menu</a>
      </div>`;
    return;
  }

  content.innerHTML = `
    <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap:1rem;">
      ${items.map(item => `
        <div style="background:var(--bg-card); border:1px solid var(--border); border-radius:var(--radius-md); overflow:hidden;">
          <img src="${item.image_url}" alt="${item.name}" style="width:100%; height:140px; object-fit:cover;"
               onerror="this.src='/assets/images/hero.png'" />
          <div style="padding:1rem;">
            <div style="font-weight:600; margin-bottom:4px;">${item.name}</div>
            <div style="font-size:0.8rem; color:var(--text-muted); margin-bottom:0.5rem;">${item.category}</div>
            <div style="color:var(--accent-lime); font-weight:700; font-size:1.1rem;">₹${item.price}</div>
          </div>
        </div>
      `).join('')}
    </div>`;
}

// ─── Admin: Load Menu ─────────────────────────────────────────────────────

async function loadAdminMenu() {
  const grid = document.getElementById('admin-menu-grid');
  grid.innerHTML = '<div class="spinner"></div>';

  const items = await apiGet('/api/menu/admin') || [];
  if (items.length === 0) {
    grid.innerHTML = '<p style="color:var(--text-muted); padding:2rem;">No menu items. Add some!</p>';
    return;
  }

  grid.innerHTML = items.map(item => `
    <div class="admin-menu-card">
      <div class="admin-menu-card-img">
        <img src="${item.image_url}" alt="${item.name}"
             onerror="this.src='/assets/images/hero.png'" />
      </div>
      <div class="admin-menu-card-body">
        <div class="admin-menu-card-name">${item.name}</div>
        <div style="font-size:0.78rem; color:var(--text-muted); margin-bottom:4px;">${item.category} · ${item.type}</div>
        <div class="admin-menu-card-price">${item.price}</div>
        <div style="display:flex; gap:4px; margin-bottom:0.5rem; flex-wrap:wrap;">
          ${item.is_bestseller ? '<span class="badge badge-bestseller">⭐ Best</span>' : ''}
          <span class="badge ${item.is_available ? 'badge-confirmed' : 'badge-cancelled'}">${item.is_available ? 'Available' : 'Unavailable'}</span>
        </div>
        <div class="admin-menu-actions">
          <button class="btn btn-outline btn-sm" onclick="toggleAvailability(${item.id}, ${item.is_available ? 0 : 1}, this)">
            ${item.is_available ? '🚫 Hide' : '✅ Show'}
          </button>
          <button class="btn btn-ghost btn-sm" style="color:var(--accent-red);"
                  onclick="deleteMenuItem(${item.id})">🗑️</button>
        </div>
      </div>
    </div>
  `).join('');
}

async function toggleAvailability(id, newVal, btn) {
  // Fetch current item data then update
  const items = await apiGet('/api/menu/admin') || [];
  const item = items.find(i => i.id === id);
  if (!item) return;
  item.is_available = newVal;
  const res = await apiPut(`/api/menu/${id}`, item);
  if (res.success) {
    showToast(newVal ? 'Item is now visible' : 'Item hidden from menu', 'success');
    loadAdminMenu();
  }
}

async function deleteMenuItem(id) {
  if (!confirm('Delete this menu item? This cannot be undone.')) return;
  const res = await apiDelete(`/api/menu/${id}`);
  if (res.success) {
    showToast('Menu item deleted', 'info');
    loadAdminMenu();
  }
}

// ─── Admin: All Reservations ──────────────────────────────────────────────

async function loadAdminReservations() {
  const content = document.getElementById('admin-res-content');
  content.innerHTML = '<div class="spinner"></div>';

  const reservations = await apiGet('/api/reservations') || [];
  document.getElementById('admin-res-count').textContent = `${reservations.length} total`;

  if (reservations.length === 0) {
    content.innerHTML = '<p style="padding:2rem; color:var(--text-muted);">No reservations yet.</p>';
    return;
  }

  content.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Name</th>
          <th>Phone</th>
          <th>Date</th>
          <th>Time</th>
          <th>Guests</th>
          <th>Occasion</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${reservations.map(r => `
          <tr>
            <td>#${String(r.id).padStart(4,'0')}</td>
            <td>${r.name}</td>
            <td>${r.phone}</td>
            <td>${formatDate(r.date)}</td>
            <td>${formatTime(r.time_slot)}</td>
            <td>${r.guests}</td>
            <td>${r.occasion || '—'}</td>
            <td><span class="badge badge-${r.status}">${r.status}</span></td>
            <td>
              <div style="display:flex; gap:4px; flex-wrap:wrap;">
                ${r.status === 'pending' ? `
                  <button class="btn btn-lime btn-sm" onclick="updateRes(${r.id}, 'confirmed')">✓ Confirm</button>
                  <button class="btn btn-ghost btn-sm" style="color:var(--accent-red);" onclick="updateRes(${r.id}, 'cancelled')">✕</button>
                ` : '—'}
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;
}

async function updateRes(id, status) {
  const res = await apiPut(`/api/reservations/${id}`, { status });
  if (res.success) {
    showToast(`Reservation ${status}`, 'success');
    loadAdminReservations();
  }
}

// ─── Admin: Messages ──────────────────────────────────────────────────────

async function loadAdminMessages() {
  const content = document.getElementById('admin-msgs-content');
  content.innerHTML = '<div class="spinner"></div>';

  const msgs = await apiGet('/api/contact') || [];

  if (msgs.length === 0) {
    content.innerHTML = '<p style="padding:2rem; color:var(--text-muted);">No messages yet.</p>';
    return;
  }

  content.innerHTML = `
    <table class="data-table">
      <thead>
        <tr><th>Name</th><th>Contact</th><th>Issue</th><th>Message</th><th>Date</th><th>Status</th><th>Action</th></tr>
      </thead>
      <tbody>
        ${msgs.map(m => `
          <tr>
            <td>${m.name}</td>
            <td>${m.email || m.phone || '—'}</td>
            <td>${m.issue_type}</td>
            <td style="max-width:200px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${m.message}">${m.message}</td>
            <td>${formatDate(m.created_at)}</td>
            <td><span class="badge badge-${m.status === 'open' ? 'pending' : 'confirmed'}">${m.status}</span></td>
            <td>
              ${m.status === 'open'
                ? `<button class="btn btn-lime btn-sm" onclick="resolveMsg(${m.id})">Resolve</button>`
                : '✓'}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;
}

async function resolveMsg(id) {
  const res = await apiPut(`/api/contact/${id}`, { status: 'resolved' });
  if (res.success) {
    showToast('Message marked as resolved', 'success');
    loadAdminMessages();
  }
}

// ─── Add Menu Modal ───────────────────────────────────────────────────────

function showAddMenuModal() {
  document.getElementById('add-menu-modal').classList.add('active');
}

function closeMenuModal() {
  document.getElementById('add-menu-modal').classList.remove('active');
}

// ─── Init ─────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async () => {

  // Login form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('login-btn');
      btn.textContent = '⏳ Signing in…';
      btn.disabled = true;

      const email    = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;

      const res = await apiPost('/api/auth/login', { email, password });

      if (res.error) {
        showToast(res.error, 'error');
        btn.textContent = 'Sign In →';
        btn.disabled = false;
      } else {
        currentUser = res.user;
        showToast(`Welcome back, ${res.user.name}!`, 'success');
        updateNavAuth();
        showDashboard(res.user);
      }
    });
  }

  // Register form
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('register-btn');
      btn.textContent = '⏳ Creating account…';
      btn.disabled = true;

      const name     = document.getElementById('reg-name').value.trim();
      const email    = document.getElementById('reg-email').value.trim();
      const phone    = document.getElementById('reg-phone').value.trim();
      const password = document.getElementById('reg-password').value;

      if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        btn.textContent = 'Create Account →';
        btn.disabled = false;
        return;
      }

      const res = await apiPost('/api/auth/register', { name, email, phone, password });

      if (res.error) {
        showToast(res.error, 'error');
        btn.textContent = 'Create Account →';
        btn.disabled = false;
      } else {
        currentUser = res.user;
        showToast(`Account created! Welcome, ${res.user.name}!`, 'success');
        updateNavAuth();
        showDashboard(res.user);
      }
    });
  }

  // Add menu form
  const addMenuForm = document.getElementById('add-menu-form');
  if (addMenuForm) {
    addMenuForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        name:         document.getElementById('mi-name').value.trim(),
        category:     document.getElementById('mi-category').value,
        type:         document.getElementById('mi-type').value,
        price:        parseFloat(document.getElementById('mi-price').value),
        spice_level:  document.getElementById('mi-spice').value,
        description:  document.getElementById('mi-desc').value.trim(),
        is_bestseller: document.getElementById('mi-bestseller').checked ? 1 : 0,
        image_url:    '/assets/images/hero.png',
        is_available: 1
      };

      const res = await apiPost('/api/menu', payload);
      if (res.success) {
        showToast('Menu item added!', 'success');
        closeMenuModal();
        addMenuForm.reset();
        loadAdminMenu();
      } else {
        showToast(res.error || 'Failed to add item', 'error');
      }
    });
  }

  // Dash logout
  const dashLogout = document.getElementById('dash-logout-btn');
  if (dashLogout) {
    dashLogout.addEventListener('click', async () => {
      await logout();
    });
  }

  // Close modal on outside click
  document.getElementById('add-menu-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'add-menu-modal') closeMenuModal();
  });

  // Check if already logged in
  await loadCurrentUser();
  if (currentUser) {
    showDashboard(currentUser);
  } else {
    showAuth();
  }
});
