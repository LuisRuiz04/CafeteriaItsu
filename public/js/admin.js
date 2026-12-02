(() => {
  const $ = (s) => document.querySelector(s);
  const dinero = (n) => '$' + n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg, error = false) {
    toastEl.textContent = msg;
    toastEl.classList.toggle('error', error);
    toastEl.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2600);
  }

  try {
    const msg = sessionStorage.getItem('admin_toast');
    if (msg) { sessionStorage.removeItem('admin_toast'); setTimeout(() => toast(msg), 300); }
  } catch {}

  document.querySelectorAll('.contar').forEach((el, i) => {
    const final = Number(el.dataset.valor);
    const esDinero = el.dataset.dinero === '1';
    const inicio = performance.now() + i * 120;
    const paso = (ahora) => {
      const t = Math.max(0, Math.min((ahora - inicio) / 1100, 1));
      const v = final * (1 - Math.pow(1 - t, 3));
      el.textContent = esDinero ? dinero(v) : Math.round(v).toLocaleString('es-MX');
      if (t < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });

  const form = $('#formProducto');
  const pEmoji = $('#pEmoji');
  const vpEmoji = $('#vpEmoji'), vpNombre = $('#vpNombre'), vpPrecio = $('#vpPrecio');

  $('#emojis').addEventListener('click', (e) => {
    const op = e.target.closest('.emoji-op');
    if (!op) return;
    document.querySelectorAll('.emoji-op').forEach(b => { b.classList.remove('elegido'); b.setAttribute('aria-checked', 'false'); });
    op.classList.add('elegido');
    op.setAttribute('aria-checked', 'true');
    pEmoji.value = op.dataset.emoji;
    vpEmoji.textContent = op.dataset.emoji;
    vpEmoji.classList.remove('pop'); void vpEmoji.offsetWidth; vpEmoji.classList.add('pop');
  });

  $('#pNombre').addEventListener('input', (e) => { vpNombre.textContent = e.target.value.trim() || 'Nombre del producto'; });
  $('#pPrecio').addEventListener('input', (e) => { vpPrecio.textContent = dinero(Number(e.target.value) || 0); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!pEmoji.value) {
      toast('Elige un emoji para el producto', true);
      $('#emojis').classList.remove('sacudir'); void $('#emojis').offsetWidth; $('#emojis').classList.add('sacudir');
      return;
    }
    const btn = $('#btnGuardar');
    btn.disabled = true; btn.classList.add('cargando');
    try {
      const datos = Object.fromEntries(new FormData(form));
      const res = await fetch('/api/productos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      try { sessionStorage.setItem('admin_toast', `${data.emoji} ${data.nombre} agregado al menú`); } catch {}
      location.reload();
    } catch (err) {
      toast(err.message, true);
      btn.disabled = false; btn.classList.remove('cargando');
    }
  });

  $('#listaProductos').addEventListener('change', async (e) => {
    const check = e.target;
    if (check.type !== 'checkbox') return;
    const li = check.closest('.lp');
    const disponible = check.checked;
    li.classList.toggle('apagado', !disponible);
    try {
      const res = await fetch(`/api/productos/${li.dataset.id}/disponible`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ disponible }),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'Error');
      const nombre = li.querySelector('strong').textContent;
      toast(disponible ? `✅ ${nombre} disponible` : `🚫 ${nombre} marcado como agotado`);
    } catch (err) {
      check.checked = !disponible;
      li.classList.toggle('apagado', disponible);
      toast(err.message, true);
    }
  });

  const modal = $('#modalConfirmar');
  const abrir = () => { modal.classList.add('visible'); modal.setAttribute('aria-hidden', 'false'); };
  const cerrar = () => { modal.classList.remove('visible'); modal.setAttribute('aria-hidden', 'true'); };
  $('#btnReiniciar').addEventListener('click', abrir);
  $('#cancelarBorrar').addEventListener('click', cerrar);
  modal.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });

  $('#confirmarBorrar').addEventListener('click', async () => {
    try {
      const res = await fetch('/api/pedidos/hoy', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      try { sessionStorage.setItem('admin_toast', `🗑️ Se borraron ${data.borrados} pedidos. El turno empieza en 1.`); } catch {}
      location.href = '/admin';
    } catch (err) {
      cerrar();
      toast(err.message, true);
    }
  });
})();
