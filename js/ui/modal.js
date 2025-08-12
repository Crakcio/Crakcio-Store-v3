// Modal base reutilizable
export function openModal({ title = '', content = '', actions = [] } = {}){
  closeModal();
  const overlay = document.createElement('div');
  overlay.id = 'modalOverlay';
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
      <header class="modal-head">
        <h3 id="modalTitle">${escapeHtml(title)}</h3>
        <button class="icon-btn" data-close aria-label="Cerrar">✕</button>
      </header>
      <div class="modal-body">${content}</div>
      <footer class="modal-foot">${actions.map(btn=>`<button class="btn ${btn.ghost?'btn-ghost':''}" data-act="${btn.act||''}">${escapeHtml(btn.label||'Acción')}</button>`).join('')}</footer>
    </div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e)=>{ if(e.target===overlay || e.target.closest('[data-close]')) closeModal(); });
  overlay.addEventListener('click', (e)=>{
    const b = e.target.closest('[data-act]'); if(!b) return;
    const act = b.getAttribute('data-act');
    const fn = actions.find(a=>a.act===act)?.onClick;
    fn?.();
  });
  // focus trap mínimo
  setTimeout(()=> overlay.querySelector('[data-close]')?.focus(), 0);
}
export function closeModal(){ document.getElementById('modalOverlay')?.remove(); }
function escapeHtml(s=''){ return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c])); }
