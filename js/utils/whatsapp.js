export async function redirectWhatsApp(order){
  try{
    const lines = [
      `Pedido #${order.id}`,
      `Total: S/ ${order.total}`,
      `Método: ${order.metodo_pago.toUpperCase()}`,
      `Cliente: ${order.cliente?.nombre || ''}`,
      `Tel: ${order.cliente?.telefono || ''}`,
      `Dir: ${order.cliente?.direccion || ''}`,
      '',
      'Productos:'
    ];
    for(const it of order.items){
      lines.push(`- ${it.nombre} x${it.qty} — S/ ${it.precio * it.qty}`);
    }
    const msg = encodeURIComponent(lines.join('\n'));
    // Reemplaza 51xxxxxxxxx por tu número de WhatsApp de tienda
    const phone = '51999207025';
    const url = `https://wa.me/${phone}?text=${msg}`;
    window.location.href = url;
  }catch(err){ console.error('redirectWhatsApp', err); }
}
