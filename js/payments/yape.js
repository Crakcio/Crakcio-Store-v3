// js/payments/yape.js
import { supabase } from '../supabaseClient.js';
import { getCart, clearCart } from '../cart/cart.js';

export function openYapeModal({ total = 0, items = [] } = {}) {
  let el = document.getElementById('yape-modal');
  if (!el) {
    el = document.createElement('div');
    el.id = 'yape-modal';
    el.className = 'pay-modal hidden';
    el.innerHTML = `
      <div class="pay-backdrop"></div>
      <div class="pay-sheet" role="dialog" aria-labelledby="yape-title">
        <header class="pay-head">
          <h3 id="yape-title">Pagar con Yape</h3>
          <button class="icon-btn" id="yapeClose" aria-label="Cerrar">✕</button>
        </header>
        <div class="pay-body">
          <div class="row" style="justify-content:space-between;align-items:center">
            <div>Total a pagar</div><strong id="yapeTotal">S/ 0.00</strong>
          </div>
          <div class="panel" style="margin-top:10px">
            <div class="row" style="gap:16px;align-items:center;flex-wrap:wrap">
              <img id="yapeQr" src="../../images/payments/plin-qr.jpeg" alt="QR Yape" style="width:140px;height:140px;object-fit:cover;border-radius:12px;border:1px solid var(--border)" onerror="this.style.display='none'">
              <div class="col" style="min-width:240px">
                <div class="muted">Número Yape</div>
                <div style="font-weight:700;font-size:18px" id="yapeNumber">+51999207025</div>
                <div style="margin-top:8px">
                  <label>Código o adjunta voucher (opcional)</label>
                  <input id="yapeCode" class="input" placeholder="Código de operación" />
                  <input id="yapeFile" type="file" accept="image/*" class="input" style="margin-top:8px" />
                </div>
              </div>
            </div>
          </div>
          <div class="row" style="justify-content:flex-end;gap:10px;margin-top:12px">
            <button class="btn btn-ghost" id="yapeCancel">Cancelar</button>
            <button class="btn" id="yapeConfirm">He pagado</button>
          </div>
          <small class="muted" style="display:block;margin-top:10px">* Validaremos tu pago y te avisaremos por correo.</small>
        </div>
      </div>
    `;
    document.body.appendChild(el);

    // Estilos mínimos (usa los de pay-modal si ya los agregaste)
    if (!document.getElementById('pay-styles')) {
      const style = document.createElement('style');
      style.id = 'pay-styles';
      style.textContent = `
        .pay-modal.hidden{display:none}
        .pay-modal{position:fixed;inset:0;z-index:120}
        .pay-modal .pay-backdrop{position:absolute;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(2px)}
        .pay-modal .pay-sheet{position:relative;margin:8vh auto 0;max-width:560px;background:var(--bg-1);
          border:1px solid var(--border);border-radius:16px;box-shadow:var(--shadow-soft);padding:10px}
        .pay-head{display:flex;align-items:center;justify-content:space-between;padding:6px 6px 0}
        .pay-body{padding:10px}
      `;
      document.head.appendChild(style);
    }

    // Eventos
    el.querySelector('.pay-backdrop').addEventListener('click', close);
    el.querySelector('#yapeClose').addEventListener('click', close);
    el.querySelector('#yapeCancel').addEventListener('click', close);
    el.querySelector('#yapeConfirm').addEventListener('click', () => confirmYape());
  }

  // Set total visible
  el.querySelector('#yapeTotal').textContent = `S/ ${Number(total).toFixed(2)}`;

  open();

  function open(){ el.classList.remove('hidden'); document.body.style.overflow = 'hidden'; }
  function close(){ el.classList.add('hidden'); document.body.style.overflow = ''; }

  async function confirmYape() {
    // (opcional) subir voucher a storage si quieres — por ahora lo ignoramos
    const code = (document.getElementById('yapeCode')?.value || '').trim();
    try {
      // Datos carrito y perfil
      const { items: cartItems, total: cartTotal } = getCart();
      if (!cartItems.length) { alert('Tu carrito está vacío.'); return; }

      // Obtener perfil para cliente (nombre/telefono/direccion)
      const { data: { user } } = await supabase.auth.getUser();
      const { data: perfil } = user ? await supabase
        .from('usuarios')
        .select('nombre, telefono, direccion')
        .eq('user_id', user.id)
        .maybeSingle() : { data: null };
      const cliente = {
        nombre: perfil?.nombre || '',
        telefono: perfil?.telefono || '',
        direccion: perfil?.direccion || ''
      };

      const { data: pedidoId, error } = await supabase.rpc('place_order', {
        p_user_id: user?.id || null,
        p_cliente: cliente,
        p_metodo_pago: 'yape',
        p_items: cartItems.map(it => ({ id: it.id, qty: it.qty, precio: it.precio }))
      });

      if (error) { console.error(error); alert('No se pudo crear el pedido.'); return; }

      clearCart();
      close();
      alert(`¡Pago enviado! Pedido #${pedidoId} creado.\nCódigo ref: ${code || '—'}`);
      location.href = 'pedidos.html';
    } catch (e) {
      console.error(e);
      alert('Ocurrió un error al confirmar el pago.');
    }
  }
}

window.openYapeModal = openYapeModal;
