/* ═══════════════════════════════════════════════════════════════════════════
   HOME PAGE JS — Menu loading, search, filter logic
═══════════════════════════════════════════════════════════════════════════ */

let allMenuItems = [];
let activeFilters = new Set();
let activeCategory = 'all';
let searchText = '';

// ─── Render Food Cards ────────────────────────────────────────────────────

function buildFoodCard(item) {
  const isFav = userFavourites.has(item.id);
  const spiceEmoji = getSpiceEmoji(item.spice_level);
  const vegIcon = item.type === 'veg'
    ? '<div class="veg-icon"></div>'
    : '<div class="nonveg-icon"></div>';

  return `
    <div class="food-card" id="food-card-${item.id}" data-id="${item.id}">
      <div class="food-card-image">
        <img src="${item.image_url}" alt="${item.name}" loading="lazy"
             onerror="this.src='/assets/images/hero.png'" />
        <div class="food-card-badges">
          ${item.is_bestseller ? '<span class="badge badge-bestseller">⭐ Bestseller</span>' : ''}
          <span class="badge ${item.type === 'veg' ? 'badge-veg' : 'badge-nonveg'}">
            ${item.type === 'veg' ? '🟢 Veg' : '🔴 Non-Veg'}
          </span>
        </div>
        <button class="fav-btn ${isFav ? 'active' : ''}"
                id="fav-btn-${item.id}"
                onclick="toggleFavourite(${item.id}, this)"
                aria-label="Add to favourites">
          ${isFav ? '♥' : '♡'}
        </button>
        <span class="spice-badge">${spiceEmoji} ${item.spice_level}</span>
      </div>
      <div class="food-card-body">
        <div class="food-card-header">
          ${vegIcon}
          <span class="food-card-name">${item.name}</span>
        </div>
        <p class="food-card-desc">${item.description || 'A delicious dish crafted with premium ingredients.'}</p>
        <div class="food-card-footer">
          <span class="food-price">${item.price}</span>
          <span class="food-category-tag">${item.category}</span>
        </div>
      </div>
    </div>
  `;
}

function renderMenu() {
  const grid = document.getElementById('food-cards-grid');
  const countEl = document.getElementById('results-count');

  let items = [...allMenuItems];

  // Category filter
  if (activeCategory !== 'all') {
    items = items.filter(i => i.category === activeCategory);
  }

  // Search
  if (searchText.trim()) {
    const q = searchText.toLowerCase();
    items = items.filter(i =>
      i.name.toLowerCase().includes(q) ||
      (i.description || '').toLowerCase().includes(q) ||
      i.category.toLowerCase().includes(q)
    );
  }

  // Active chip filters
  if (activeFilters.has('veg'))        items = items.filter(i => i.type === 'veg');
  if (activeFilters.has('nonveg'))     items = items.filter(i => i.type === 'nonveg');
  if (activeFilters.has('bestseller')) items = items.filter(i => i.is_bestseller);
  if (activeFilters.has('under300'))   items = items.filter(i => i.price < 300);
  if (activeFilters.has('under600'))   items = items.filter(i => i.price >= 300 && i.price <= 600);
  if (activeFilters.has('above600'))   items = items.filter(i => i.price > 600);

  countEl.textContent = items.length;

  if (items.length === 0) {
    grid.innerHTML = `
      <div class="no-results">
        <span class="emoji">🍽️</span>
        <h3>No dishes found</h3>
        <p>Try a different search or filter combination</p>
        <button class="btn btn-outline btn-sm" style="margin-top:1rem" onclick="resetFilters()">Reset Filters</button>
      </div>
    `;
  } else {
    grid.innerHTML = items.map(buildFoodCard).join('');
    initScrollAnimations();
  }
}

function resetFilters() {
  activeFilters.clear();
  activeCategory = 'all';
  searchText = '';
  document.getElementById('menu-search').value = '';
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
  document.querySelectorAll('.cat-tab').forEach(t => t.classList.remove('active'));
  document.querySelector('.cat-tab[data-cat="all"]').classList.add('active');
  renderMenu();
}

// ─── Load Menu Data ───────────────────────────────────────────────────────

async function loadMenu() {
  const grid = document.getElementById('food-cards-grid');
  grid.innerHTML = '<div class="spinner"></div>';

  allMenuItems = await apiGet('/api/menu') || [];
  renderMenu();
}

// ─── Init ─────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  loadMenu();

  // Search input
  const searchInput = document.getElementById('menu-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchText = e.target.value;
      renderMenu();
    });
  }

  // Filter chips
  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const filter = chip.dataset.filter;
      // For mutual exclusive price filters, deselect others in same group
      const priceFilters = ['under300', 'under600', 'above600'];
      const vegFilters   = ['veg', 'nonveg'];

      if (priceFilters.includes(filter)) {
        priceFilters.forEach(f => {
          if (f !== filter) activeFilters.delete(f);
        });
        document.querySelectorAll('.filter-chip[data-filter="under300"], .filter-chip[data-filter="under600"], .filter-chip[data-filter="above600"]')
          .forEach(c => c.classList.remove('active'));
      }
      if (vegFilters.includes(filter)) {
        vegFilters.forEach(f => {
          if (f !== filter) activeFilters.delete(f);
        });
        document.querySelectorAll('.filter-chip[data-filter="veg"], .filter-chip[data-filter="nonveg"]')
          .forEach(c => c.classList.remove('active'));
      }

      if (activeFilters.has(filter)) {
        activeFilters.delete(filter);
        chip.classList.remove('active');
      } else {
        activeFilters.add(filter);
        chip.classList.add('active');
      }
      renderMenu();
    });
  });

  // Category tabs
  document.querySelectorAll('.cat-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.cat-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeCategory = tab.dataset.cat;
      renderMenu();
    });
  });
});
