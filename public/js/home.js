/* ═══════════════════════════════════════════════════════════════════════════
   HOME PAGE JS — Menu loading, search, filter logic
   Fixed version:
   - removes double rupee sign
   - keeps previous local food images from /assets/images
   - uses official menu data from backend when /api/menu works
   - safe fallback if API fails
═══════════════════════════════════════════════════════════════════════════ */

let allMenuItems = [];
let activeFilters = new Set();
let activeCategory = 'all';
let searchText = '';

const LOCAL_FOOD_IMAGES = {
  biryani: '/assets/images/biryani.png',
  paneer: '/assets/images/paneer_tikka.png',
  chicken: '/assets/images/chilli_chicken.png',
  chinese: '/assets/images/chilli_chicken.png',
  honey: '/assets/images/honey_chilli.png',
  butterPaneer: '/assets/images/butter_paneer.png',
  drinks: '/assets/images/drinks.png',
  brownie: '/assets/images/brownie.png',
  default: '/assets/images/hero.png'
};

const FALLBACK_MENU_ITEMS = [
  {
    id: 101,
    name: 'Creamy Chilli Lime Paneer Skewer',
    description: 'Soft paneer marinated in chilli and lime, grilled with mint and spices.',
    price: 359,
    category: 'Starters',
    type: 'veg',
    is_bestseller: true,
    spice_level: 'Medium',
    image_url: LOCAL_FOOD_IMAGES.paneer
  },
  {
    id: 102,
    name: 'Honey Chilli Potato',
    description: 'Deep-fried potatoes tossed with sweet and spicy sauce.',
    price: 269,
    category: 'Chinese',
    type: 'veg',
    is_bestseller: true,
    spice_level: 'Medium',
    image_url: LOCAL_FOOD_IMAGES.honey
  },
  {
    id: 103,
    name: 'Chilli Lime Chicken Seekh Kebab',
    description: 'Minced chicken mixed with spices, skewered, grilled and lime-finished.',
    price: 389,
    category: 'Starters',
    type: 'nonveg',
    is_bestseller: true,
    spice_level: 'Medium',
    image_url: LOCAL_FOOD_IMAGES.chicken
  },
  {
    id: 104,
    name: "Chef's Veg Supreme Biryani",
    description: "Aromatic basmati rice layered with mixed vegetables and chef's spices.",
    price: 379,
    category: 'Biryani',
    type: 'veg',
    is_bestseller: true,
    spice_level: 'Medium',
    image_url: LOCAL_FOOD_IMAGES.biryani
  },
  {
    id: 105,
    name: 'Royal Hyderabadi Chicken Biryani',
    description: 'Tender chicken marinated in bold spices, cooked with basmati rice.',
    price: 339,
    category: 'Biryani',
    type: 'nonveg',
    is_bestseller: true,
    spice_level: 'Medium',
    image_url: LOCAL_FOOD_IMAGES.biryani
  },
  {
    id: 106,
    name: 'Chilli Paneer Lava',
    description: 'Paneer cubes cooked in hot spicy chilli gravy with peppers and lime.',
    price: 345,
    category: 'Chinese',
    type: 'veg',
    is_bestseller: true,
    spice_level: 'Hot',
    image_url: LOCAL_FOOD_IMAGES.chinese
  },
  {
    id: 107,
    name: 'Chilli Chicken Inferno',
    description: 'Boneless chicken pieces stir-fried in a sizzling chilli gravy.',
    price: 399,
    category: 'Chinese',
    type: 'nonveg',
    is_bestseller: true,
    spice_level: 'Extra Hot',
    image_url: LOCAL_FOOD_IMAGES.chicken
  },
  {
    id: 108,
    name: 'Silky Butter Paneer',
    description: 'Paneer cooked in creamy buttery tomato gravy.',
    price: 369,
    category: 'Main Course',
    type: 'veg',
    is_bestseller: true,
    spice_level: 'Mild',
    image_url: LOCAL_FOOD_IMAGES.butterPaneer
  },
  {
    id: 109,
    name: 'Butter Chicken',
    description: 'Yogurt marinated boneless roasted chicken simmered in tomato gravy and butter.',
    price: 455,
    category: 'Main Course',
    type: 'nonveg',
    is_bestseller: true,
    spice_level: 'Mild',
    image_url: LOCAL_FOOD_IMAGES.butterPaneer
  },
  {
    id: 110,
    name: 'Butter Naan',
    description: 'Soft flatbread brushed generously with melted butter.',
    price: 49,
    category: 'Bread',
    type: 'veg',
    is_bestseller: true,
    spice_level: 'Mild',
    image_url: LOCAL_FOOD_IMAGES.butterPaneer
  },
  {
    id: 111,
    name: 'Blue Lagoon',
    description: 'Fresh fusion of lime juice, blue curacao, fizzy soda and grenadine.',
    price: 199,
    category: 'Drinks',
    type: 'veg',
    is_bestseller: true,
    spice_level: 'Mild',
    image_url: LOCAL_FOOD_IMAGES.drinks
  },
  {
    id: 112,
    name: 'Sizzling Brownie With Ice Cream',
    description: 'Decadent brownie served on a sizzling hot plate topped with ice cream.',
    price: 269,
    category: 'Dessert',
    type: 'veg',
    is_bestseller: true,
    spice_level: 'Mild',
    image_url: LOCAL_FOOD_IMAGES.brownie
  }
];

function getSafeFavourites() {
  if (typeof userFavourites !== 'undefined' && userFavourites && typeof userFavourites.has === 'function') {
    return userFavourites;
  }
  return new Set();
}

function safeSpiceEmoji(level) {
  if (typeof getSpiceEmoji === 'function') {
    return getSpiceEmoji(level || 'Mild');
  }

  const text = String(level || 'Mild').toLowerCase();
  if (text.includes('extra')) return '🌶️🌶️🌶️';
  if (text.includes('hot')) return '🌶️🌶️';
  if (text.includes('medium')) return '🌶️';
  return '🌿';
}

function parsePrice(price) {
  if (typeof price === 'number') return Math.round(price);

  const cleaned = String(price || '').replace(/[^\d.]/g, '');
  const value = Number(cleaned);

  return Number.isFinite(value) ? Math.round(value) : 0;
}

/*
  IMPORTANT:
  We return only the number, not "₹359".
  Your CSS already adds the rupee sign before .food-price.
  Returning ₹ here was causing double rupee like ₹₹359.
*/
function formatPrice(price) {
  const value = parsePrice(price);
  return value ? String(value) : '199';
}

function pickImageForItem(item) {
  const existing = item.image_url || item.image || item.photo || item.photo_url;

  // Prefer the original local images from the project/database.
  if (existing && existing !== 'undefined' && existing !== 'null') {
    return existing;
  }

  const text = `${item.name || ''} ${item.category || ''}`.toLowerCase();

  if (text.includes('biryani') || text.includes('rice') || text.includes('pulao')) return LOCAL_FOOD_IMAGES.biryani;
  if (text.includes('paneer') || text.includes('tikka') || text.includes('kebab')) return LOCAL_FOOD_IMAGES.paneer;
  if (text.includes('chicken') || text.includes('mutton') || text.includes('fish') || text.includes('prawn')) return LOCAL_FOOD_IMAGES.chicken;
  if (text.includes('noodle') || text.includes('chinese') || text.includes('manchurian')) return LOCAL_FOOD_IMAGES.chinese;
  if (text.includes('potato') || text.includes('spring roll') || text.includes('sandwich') || text.includes('burger')) return LOCAL_FOOD_IMAGES.honey;
  if (text.includes('drink') || text.includes('mojito') || text.includes('coffee') || text.includes('shake') || text.includes('soda')) return LOCAL_FOOD_IMAGES.drinks;
  if (text.includes('dessert') || text.includes('brownie') || text.includes('ice') || text.includes('pie') || text.includes('gulab')) return LOCAL_FOOD_IMAGES.brownie;
  if (text.includes('naan') || text.includes('roti') || text.includes('kulcha') || text.includes('paratha') || text.includes('main')) return LOCAL_FOOD_IMAGES.butterPaneer;

  return LOCAL_FOOD_IMAGES.default;
}

function normalizeMenuItem(item, index) {
  const priceNumber = parsePrice(item.price);
  const category = item.category || 'Main Course';
  const typeText = String(item.type || item.food_type || item.diet || 'veg').toLowerCase();

  return {
    ...item,
    id: item.id || index + 1,
    name: item.name || `Special Dish ${index + 1}`,
    description: item.description || 'A delicious dish crafted with premium ingredients.',
    price: priceNumber,
    display_price: formatPrice(priceNumber),
    category,
    type: typeText.includes('non') || typeText.includes('chicken') || typeText.includes('mutton') || typeText.includes('fish') || typeText.includes('prawn') || typeText.includes('egg') ? 'nonveg' : 'veg',
    is_bestseller: Boolean(Number(item.is_bestseller || item.bestseller || item.popular || 0)),
    spice_level: item.spice_level || 'Medium',
    image_url: pickImageForItem(item)
  };
}

function buildFoodCard(item) {
  const favourites = getSafeFavourites();
  const isFav = favourites.has(item.id);
  const spiceEmoji = safeSpiceEmoji(item.spice_level);

  const vegIcon = item.type === 'veg'
    ? '<div class="veg-icon"></div>'
    : '<div class="nonveg-icon"></div>';

  return `
    <div class="food-card clickable" id="food-card-${item.id}" data-id="${item.id}">
      <div class="food-card-image">
        <img src="${item.image_url}" alt="${item.name}" loading="lazy"
             onerror="this.onerror=null; this.src='${LOCAL_FOOD_IMAGES.default}'" />

        <div class="food-card-badges">
          ${item.is_bestseller ? '<span class="badge badge-bestseller">⭐ Bestseller</span>' : ''}
          <span class="badge ${item.type === 'veg' ? 'badge-veg' : 'badge-nonveg'}">
            ${item.type === 'veg' ? '🟢 Veg' : '🔴 Non-Veg'}
          </span>
        </div>

        <button class="fav-btn ${isFav ? 'active' : ''}"
                id="fav-btn-${item.id}"
                onclick="if(typeof toggleFavourite === 'function'){toggleFavourite(${item.id}, this)}"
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

        <p class="food-card-desc">${item.description}</p>

        <div class="food-card-footer">
          <span class="food-price">${item.display_price}</span>
          <span class="food-category-tag">${item.category}</span>
        </div>
      </div>
    </div>
  `;
}

function renderMenu() {
  const grid = document.getElementById('food-cards-grid');
  const countEl = document.getElementById('results-count');

  if (!grid || !countEl) return;

  let items = [...allMenuItems];

  if (activeCategory !== 'all') {
    items = items.filter(i => i.category === activeCategory);
  }

  if (searchText.trim()) {
    const q = searchText.toLowerCase();

    items = items.filter(i =>
      i.name.toLowerCase().includes(q) ||
      (i.description || '').toLowerCase().includes(q) ||
      i.category.toLowerCase().includes(q)
    );
  }

  if (activeFilters.has('veg')) {
    items = items.filter(i => i.type === 'veg');
  }

  if (activeFilters.has('nonveg')) {
    items = items.filter(i => i.type === 'nonveg');
  }

  if (activeFilters.has('bestseller')) {
    items = items.filter(i => i.is_bestseller);
  }

  if (activeFilters.has('under300')) {
    items = items.filter(i => i.price < 300);
  }

  if (activeFilters.has('under600')) {
    items = items.filter(i => i.price >= 300 && i.price <= 600);
  }

  if (activeFilters.has('above600')) {
    items = items.filter(i => i.price > 600);
  }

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

    if (typeof initScrollAnimations === 'function') {
      initScrollAnimations();
    }
  }
}

function resetFilters() {
  activeFilters.clear();
  activeCategory = 'all';
  searchText = '';

  const searchInput = document.getElementById('menu-search');
  if (searchInput) searchInput.value = '';

  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
  document.querySelectorAll('.cat-tab').forEach(t => t.classList.remove('active'));

  const allTab = document.querySelector('.cat-tab[data-cat="all"]');
  if (allTab) allTab.classList.add('active');

  renderMenu();
}

async function loadMenu() {
  const grid = document.getElementById('food-cards-grid');

  if (grid) {
    grid.innerHTML = '<div class="spinner"></div>';
  }

  try {
    const apiItems = typeof apiGet === 'function' ? await apiGet('/api/menu') : [];

    if (Array.isArray(apiItems) && apiItems.length > 0) {
      allMenuItems = apiItems.map(normalizeMenuItem);
    } else {
      allMenuItems = FALLBACK_MENU_ITEMS.map(normalizeMenuItem);
    }
  } catch (error) {
    console.warn('Menu API failed. Showing fallback menu:', error);
    allMenuItems = FALLBACK_MENU_ITEMS.map(normalizeMenuItem);
  }

  renderMenu();
}

function initThemeToggle() {
  const themeToggle = document.getElementById('themeToggle') || document.getElementById('theme-toggle');

  if (!themeToggle) return;

  const savedTheme = localStorage.getItem('chilliTheme') || 'dark';

  document.body.classList.toggle('light-theme', savedTheme === 'light');
  themeToggle.textContent = savedTheme === 'light' ? '☀️ Theme' : '🌙 Theme';

  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('light-theme');

    const isLight = document.body.classList.contains('light-theme');
    localStorage.setItem('chilliTheme', isLight ? 'light' : 'dark');
    themeToggle.textContent = isLight ? '☀️ Theme' : '🌙 Theme';
  });
}

document.addEventListener('DOMContentLoaded', () => {
  loadMenu();
  initThemeToggle();

  const searchInput = document.getElementById('menu-search');

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchText = e.target.value;
      renderMenu();
    });
  }

  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const filter = chip.dataset.filter;
      const priceFilters = ['under300', 'under600', 'above600'];
      const vegFilters = ['veg', 'nonveg'];

      if (priceFilters.includes(filter)) {
        priceFilters.forEach(f => {
          if (f !== filter) activeFilters.delete(f);
        });

        document
          .querySelectorAll('.filter-chip[data-filter="under300"], .filter-chip[data-filter="under600"], .filter-chip[data-filter="above600"]')
          .forEach(c => c.classList.remove('active'));
      }

      if (vegFilters.includes(filter)) {
        vegFilters.forEach(f => {
          if (f !== filter) activeFilters.delete(f);
        });

        document
          .querySelectorAll('.filter-chip[data-filter="veg"], .filter-chip[data-filter="nonveg"]')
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

  document.querySelectorAll('.cat-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.cat-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      activeCategory = tab.dataset.cat;
      renderMenu();
    });
  });
});