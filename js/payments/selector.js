// FILE: js/payments/selector.js
// Modal selector de pago (Yape / Plin) – drop-in
export function openPaymentSelector({ total = 0, items = [] } = {}) {
  // crea modal si no existe
  let modal = document.getElementById('pay-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'pay-modal';
    modal.className = 'pay-modal hidden';
    modal.innerHTML = `
      <div class="pay-backdrop"></div>
      <div class="pay-sheet" role="dialog" aria-labelledby="pay-title">
        <header class="pay-head">
          <h3 id="pay-title">Selecciona método de pago</h3>
          <button class="icon-btn" id="payClose" aria-label="Cerrar">✕</button>
        </header>
        <div class="pay-body">
          <div class="row" style="justify-content:space-between;align-items:center">
            <div>Total</div>
            <strong id="payTotal">S/ 0.00</strong>
          </div>
          <div class="row" style="gap:10px;margin-top:12px;flex-wrap:wrap">
            <button class="btn" id="btnYape">Pagar con Yape</button>
            <button class="btn btn-ghost" id="btnPlin">Pagar con Plin</button>
          </div>
          <small class="muted" style="display:block;margin-top:10px">Finaliza el pago y vuelve para confirmar.</small>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // eventos básicos
    modal.querySelector('#payClose').addEventListener('click', close);
    modal.querySelector('.pay-backdrop').addEventListener('click', close);
    modal.querySelector('#btnYape').addEventListener('click', () => handle('yape'));
    modal.querySelector('#btnPlin').addEventListener('click', () => handle('plin'));
  }

  // set total y abrir
  modal.querySelector('#payTotal').textContent = `S/ ${Number(total).toFixed(2)}`;
  open();

  function open(){ modal.classList.remove('hidden'); document.body.style.overflow = 'hidden'; }
  function close(){ modal.classList.add('hidden'); document.body.style.overflow = ''; }

  function handle(metodo){
    // Si existen modales específicos, úsalos
    if (metodo === 'yape' && typeof window.openYapeModal === 'function') {
      window.openYapeModal({ total, items });
      close(); return;
    }
    if (metodo === 'plin' && typeof window.openPlinModal === 'function') {
      window.openPlinModal({ total, items });
      close(); return;
    }
    // Fallback simple
    alert(`Simulando pago con ${metodo.toUpperCase()} por S/ ${Number(total).toFixed(2)}.\n(Implementa js/payments/${metodo}.js para flujo real)`);
    close();
  }
}

// exponer en window para checkout.js
window.openPaymentSelector = openPaymentSelector;
