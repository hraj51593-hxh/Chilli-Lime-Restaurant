/* ═══════════════════════════════════════════════════════════════════════════
   API — Shared HTTP helpers and utilities
═══════════════════════════════════════════════════════════════════════════ */

const API_BASE = '';  // Same origin (served by Flask)

// ─── HTTP Helpers ─────────────────────────────────────────────────────────

async function apiGet(path) {
  try {
    const res = await fetch(API_BASE + path, { credentials: 'include' });
    return await res.json();
  } catch (e) {
    console.error('GET Error:', e);
    return null;
  }
}

async function apiPost(path, body) {
  try {
    const res = await fetch(API_BASE + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body)
    });
    return await res.json();
  } catch (e) {
    console.error('POST Error:', e);
    return { error: 'Network error' };
  }
}

async function apiPut(path, body) {
  try {
    const res = await fetch(API_BASE + path, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body)
    });
    return await res.json();
  } catch (e) {
    console.error('PUT Error:', e);
    return { error: 'Network error' };
  }
}

async function apiDelete(path) {
  try {
    const res = await fetch(API_BASE + path, {
      method: 'DELETE',
      credentials: 'include'
    });
    return await res.json();
  } catch (e) {
    console.error('DELETE Error:', e);
    return { error: 'Network error' };
  }
}

// ─── Toast Notifications ──────────────────────────────────────────────────

function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || icons.info}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
}

// ─── Auth State ───────────────────────────────────────────────────────────

let currentUser = null;

async function loadCurrentUser() {
  const data = await apiGet('/api/auth/me');
  currentUser = data?.user || null;
  updateNavAuth();
  return currentUser;
}

function updateNavAuth() {
  const loginLink  = document.getElementById('nav-login-link');
  const userMenu   = document.getElementById('nav-user-menu');
  const userNameEl = document.getElementById('nav-user-name');

  if (!loginLink) return;

  if (currentUser) {
    loginLink.style.display = 'none';
    if (userMenu) {
      userMenu.style.display = 'flex';
      if (userNameEl) userNameEl.textContent = currentUser.name.split(' ')[0];
    }
  } else {
    loginLink.style.display = 'flex';
    if (userMenu) userMenu.style.display = 'none';
  }
}

async function logout() {
  await apiPost('/api/auth/logout', {});
  currentUser = null;
  updateNavAuth();
  showToast('Logged out successfully', 'success');
  setTimeout(() => { window.location.href = '/'; }, 1000);
}

// ─── Navbar Scroll Effect ─────────────────────────────────────────────────

function initNavbar() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;

  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  }, { passive: true });

  // Hamburger menu
  const hamburger = document.getElementById('hamburger-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => {
      mobileMenu.classList.toggle('open');
      const spans = hamburger.querySelectorAll('span');
      if (mobileMenu.classList.contains('open')) {
        spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
        spans[1].style.opacity   = '0';
        spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
      } else {
        spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
      }
    });
  }

  // Active nav link
  const currentPath = window.location.pathname;
  document.querySelectorAll('.nav-links a, .mobile-menu a').forEach(link => {
    const href = link.getAttribute('href');
    if (href && (currentPath === href || currentPath.endsWith(href))) {
      link.classList.add('active');
    }
  });
}

// ─── Favourites State ─────────────────────────────────────────────────────

let userFavourites = new Set();

async function loadFavourites() {
  if (!currentUser) return;
  const items = await apiGet('/api/favourites');
  userFavourites = new Set((items || []).map(i => i.id));
}

async function toggleFavourite(itemId, btn) {
  if (!currentUser) {
    showToast('Please login to save favourites', 'info');
    setTimeout(() => { window.location.href = '/login.html'; }, 1500);
    return;
  }
  const res = await apiPost(`/api/favourites/${itemId}`, {});
  if (res.action === 'added') {
    userFavourites.add(itemId);
    btn.classList.add('active');
    btn.textContent = '♥';
    showToast('Added to favourites', 'success');
  } else {
    userFavourites.delete(itemId);
    btn.classList.remove('active');
    btn.textContent = '♡';
    showToast('Removed from favourites', 'info');
  }
}

// ─── Intersection Observer (scroll animations) ─────────────────────────────

function initScrollAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.food-card, .review-card, .info-card, .contact-card, .faq-item').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    observer.observe(el);
  });
}

// ─── Format helpers ───────────────────────────────────────────────────────

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

function formatTime(timeStr) {
  if (!timeStr) return '—';
  const [h, m] = timeStr.split(':');
  const hour = parseInt(h);
  return `${hour > 12 ? hour - 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
}

function getSpiceEmoji(level) {
  const map = { mild: '🌿', medium: '🌶️', hot: '🌶️🌶️', 'extra-hot': '🌶️🌶️🌶️' };
  return map[level] || '🌶️';
}

// ─── Init on every page ───────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async () => {
  initNavbar();
  await loadCurrentUser();
  await loadFavourites();

  // Logout button handler
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);
});
