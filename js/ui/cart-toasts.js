// /ui/cart-toasts.js
import { toastSuccess } from './toast.js';

(function attachCartToasts(){
  // Cada vez que se actualice el carrito, muestra un toast si hubo agregado
  window.addEventListener('cart:updated', (ev) => {
    const added = ev?.detail?.added;
    if (added && added.qty > 0) {
      try { toastSuccess('Agregado al carrito'); } catch {}
    }
  }, { passive: true });
})();
