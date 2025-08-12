import { applySavedTheme, toggleTheme } from './core/theme.js';
import { initCart, handleAddToCartClicks } from './cart/cart.js';
import { mountCartPanel, openCart } from './cart/panel.js';
import { initProfileMenu } from './core/profileMenu.js'
applySavedTheme();
document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);
document.getElementById('year').textContent = new Date().getFullYear();

initCart();
mountCartPanel();
handleAddToCartClicks(document);
document.getElementById('btnCarrito')?.addEventListener('click', openCart);

const form = document.getElementById('formContacto');
form.addEventListener('submit', (e)=>{
  e.preventDefault();
  const fd = new FormData(form);
  const nombre = fd.get('nombre');
  const telefono = fd.get('telefono');
  const correo = fd.get('correo');
  const mensaje = fd.get('mensaje');
  const lines = [
    'Consulta desde la web:',
    `Nombre: ${nombre}`,
    `Teléfono: ${telefono}`,
    `Correo: ${correo}`,
    '',
    `Mensaje: ${mensaje}`
  ];
  const text = encodeURIComponent(lines.join('\n'));
  const phone = '51999207025'; // tu número de atención
  const url = `https://wa.me/${phone}?text=${text}`;
  window.open(url, '_blank');
});

document.getElementById('btnWA')?.addEventListener('click',()=>{
  const url = `https://wa.me/51999207025?text=${encodeURIComponent('Hola, necesito ayuda con…')}`;
  window.open(url, '_blank');
});
document.getElementById('btnCall')?.addEventListener('click',()=>{
  window.location.href = 'tel:+51999207025';
});
document.getElementById('btnMail')?.addEventListener('click',()=>{
  window.location.href = 'mailto:ventas@crakcio.com?subject=Consulta&body=Hola%2C%20necesito%20ayuda%20con%20...';
});
