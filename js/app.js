import { applySavedTheme, toggleTheme } from './core/theme.js';
import { fetchFeatured, fetchRecent } from './api/products.js';
import { renderGrid } from './ui/render.js';
import { initCart, handleAddToCartClicks } from './cart/cart.js';
import { mountCartPanel, openCart } from './cart/panel.js';
import { initProfileMenu } from './core/profileMenu.js';
import './payments/selector.js';
import './payments/yape.js';
import './payments/plin.js';
applySavedTheme();
document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);

// Carrito
initCart();
mountCartPanel();
handleAddToCartClicks(document);
document.getElementById('btnCarrito')?.addEventListener('click', openCart);

// Perfil (dropdown dinámico)
await initProfileMenu();

// Productos home
try {
  const [destacados, recientes] = await Promise.all([
    fetchFeatured({ limit: 8 }),
    fetchRecent({ limit: 8 })
  ]);
  renderGrid('#grid-mas-vendidos', destacados);
  renderGrid('#grid-mas-recientes', recientes);
} catch (err) {
  console.error('Error inicializando productos', err);
}
