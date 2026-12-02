(() => {
  const $ = (sel) => document.querySelector(sel);
  const fab = $('#fab'), badge = $('#badge'), fabTotal = $('#fabTotal');
  const drawer = $('#drawer'), overlay = $('#overlay');
  const lista = $('#lista'), vacio = $('#vacio'), totalEl = $('#total');
  const btnConfirmar = $('#confirmar'), toastEl = $('#toast');

  const MAX = 20;
  const CLAVE_TURNO = 'cafeteria_itsu_turno';

  let carrito = {};
  try { localStorage.removeItem('cafeteria_itsu_pedido'); } catch {}

  const dinero = (n) => '$' + n.toFixed(2);

  try {
    const ultimo = JSON.parse(localStorage.getItem(CLAVE_TURNO));
    if (ultimo && ultimo.dia === new Date().toDateString()) {
      const chip = $('#chipTurno');
      chip.href = `/turno/${ultimo.id}`;
      $('#chipTurnoNum').textContent = '#' + ultimo.turno;
      fetch(`/api/turno/${ultimo.id}`)
        .then(r => (r.ok ? r.json() : { estado: 'entregado' }))
        .then(({ estado }) => {
          if (estado === 'entregado' || estado === 'cancelado') localStorage.removeItem(CLAVE_TURNO);
          else chip.hidden = false;
        })
        .catch(() => {});
    }
  } catch {}
  const totalPiezas = () => Object.values(carrito).reduce((s, p) => s + p.cantidad, 0);
  const totalDinero = () => Object.values(carrito).reduce((s, p) => s + p.precio * p.cantidad, 0);

  function reanimar(el, clase) {
    el.classList.remove(clase);
    void el.offsetWidth;
    el.classList.add(clase);
  }

  let toastTimer;
  function toast(msg, error = false) {
    toastEl.textContent = msg;
    toastEl.classList.toggle('error', error);
    toastEl.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2200);
  }

  function pintarResumen() {
    const piezas = totalPiezas();
    badge.textContent = piezas;
    fabTotal.textContent = dinero(totalDinero());
    fab.classList.toggle('visible', piezas > 0);
  }

  function pintarLista() {
    const items = Object.values(carrito);
    lista.innerHTML = '';
    items.forEach((p, i) => {
      const li = document.createElement('li');
      li.className = 'item';
      li.dataset.id = p.id;
      li.style.animationDelay = `${i * 50}ms`;
      li.innerHTML = `
        <div class="item-emoji"></div>
        <div class="item-info">
          <div class="item-nombre"></div>
          <div class="item-sub"></div>
        </div>
        <div class="contador">
          <button data-accion="menos" aria-label="Quitar uno">−</button>
          <span></span>
          <button data-accion="mas" aria-label="Agregar uno">+</button>
        </div>`;
      li.querySelector('.item-emoji').textContent = p.emoji;
      li.querySelector('.item-nombre').textContent = p.nombre;
      li.querySelector('.item-sub').textContent = dinero(p.precio * p.cantidad);
      li.querySelector('.contador span').textContent = p.cantidad;
      lista.appendChild(li);
    });
    vacio.classList.toggle('visible', items.length === 0);
    totalEl.textContent = dinero(totalDinero());
    btnConfirmar.disabled = items.length === 0;
  }

  function actualizarFila(id) {
    const li = lista.querySelector(`.item[data-id="${id}"]`);
    const p = carrito[id];
    if (!li || !p) return;
    const span = li.querySelector('.contador span');
    span.textContent = p.cantidad;
    reanimar(span, 'cambio');
    li.querySelector('.item-sub').textContent = dinero(p.precio * p.cantidad);
    totalEl.textContent = dinero(totalDinero());
    reanimar(totalEl, 'cambio');
  }

  function volarAlCarrito(card) {
    const origen = card.querySelector('.card-emoji span').getBoundingClientRect();
    const destino = fab.getBoundingClientRect();
    const v = document.createElement('div');
    v.className = 'volador';
    v.textContent = card.dataset.emoji;
    v.style.left = origen.left + 'px';
    v.style.top = origen.top + 'px';
    document.body.appendChild(v);
    requestAnimationFrame(() => {
      const dx = destino.left + 20 - origen.left;
      const dy = destino.top - origen.top;
      v.style.transform = `translate(${dx}px, ${dy}px) scale(.3) rotate(360deg)`;
      v.style.opacity = '.3';
    });
    setTimeout(() => v.remove(), 800);
  }

  document.querySelectorAll('.card:not(.agotado) .btn-agregar').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.card');
      const id = card.dataset.id;
      if (carrito[id]) {
        if (carrito[id].cantidad >= MAX) return toast(`Máximo ${MAX} por producto`, true);
        carrito[id].cantidad++;
      } else {
        carrito[id] = {
          id: Number(id),
          nombre: card.dataset.nombre,
          precio: Number(card.dataset.precio),
          emoji: card.dataset.emoji,
          cantidad: 1,
        };
      }
      const yaVisible = fab.classList.contains('visible');
      pintarResumen();
      if (yaVisible) volarAlCarrito(card);
      setTimeout(() => { reanimar(badge, 'pop'); reanimar(fab, 'rebote'); }, yaVisible ? 650 : 0);
      toast(`${card.dataset.emoji} ${card.dataset.nombre} agregado`);
    });
  });

  lista.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-accion]');
    if (!btn) return;
    const li = btn.closest('.item');
    const id = li.dataset.id;
    const p = carrito[id];
    if (!p) return;

    if (btn.dataset.accion === 'mas') {
      if (p.cantidad >= MAX) return toast(`Máximo ${MAX} por producto`, true);
      p.cantidad++;
      actualizarFila(id);
    } else if (p.cantidad > 1) {
      p.cantidad--;
      actualizarFila(id);
    } else {
      delete carrito[id];
      li.classList.add('saliendo');
      setTimeout(pintarLista, 300);
    }
    pintarResumen();
  });

  const abrir = () => { pintarLista(); drawer.classList.add('abierto'); overlay.classList.add('abierto'); };
  const cerrar = () => { drawer.classList.remove('abierto'); overlay.classList.remove('abierto'); };
  fab.addEventListener('click', abrir);
  overlay.addEventListener('click', cerrar);
  $('#cerrar').addEventListener('click', cerrar);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });

  document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach(c => c.classList.remove('activo'));
      chip.classList.add('activo');
      const cat = chip.dataset.cat;
      let j = 0;
      document.querySelectorAll('.card').forEach(card => {
        const mostrar = cat === 'todo' || card.dataset.cat === cat;
        card.classList.toggle('oculta', !mostrar);
        card.classList.remove('filtrada');
        if (mostrar) {
          card.style.setProperty('--j', j++);
          void card.offsetWidth;
          card.classList.add('filtrada');
        }
      });
    });
  });

  const CLAVE_NOMBRE = 'cafeteria_itsu_nombre';
  const modal = $('#modalNombre'), inputNombre = $('#inputNombre'), errorNombre = $('#errorNombre');
  let nombre = '';
  try { nombre = localStorage.getItem(CLAVE_NOMBRE) || ''; } catch {}
  let alGuardarNombre = null;

  function pintarNombre() {
    $('#saludoNombre').textContent = nombre ? `, ${nombre.split(' ')[0]}` : '';
    $('#cambiarNombre').hidden = !nombre;
  }

  function pedirNombre(despues) {
    alGuardarNombre = despues || null;
    inputNombre.value = nombre;
    errorNombre.textContent = '';
    modal.classList.add('visible');
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => inputNombre.focus(), 350);
  }

  $('#formNombre').addEventListener('submit', (e) => {
    e.preventDefault();
    const valor = inputNombre.value.replace(/\s+/g, ' ').trim();
    if (valor.length < 2) {
      errorNombre.textContent = 'Escribe al menos 2 letras';
      reanimar(inputNombre, 'sacudir');
      return;
    }
    nombre = valor;
    try { localStorage.setItem(CLAVE_NOMBRE, nombre); } catch {}
    modal.classList.remove('visible');
    modal.setAttribute('aria-hidden', 'true');
    pintarNombre();
    toast(`¡Hola, ${nombre.split(' ')[0]}! 👋`);
    if (alGuardarNombre) { const f = alGuardarNombre; alGuardarNombre = null; f(); }
  });

  $('#cambiarNombre').addEventListener('click', () => pedirNombre());
  pintarNombre();
  if (!nombre) setTimeout(() => pedirNombre(), 600);

  btnConfirmar.addEventListener('click', async () => {
    const items = Object.values(carrito).map(p => ({ id: p.id, cantidad: p.cantidad }));
    if (items.length === 0) return;
    if (!nombre) return pedirNombre(() => btnConfirmar.click());

    btnConfirmar.disabled = true;
    btnConfirmar.classList.add('cargando');
    try {
      const res = await fetch('/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al registrar el pedido');

      carrito = {};
      try {
        localStorage.setItem(CLAVE_TURNO, JSON.stringify({ id: data.id, turno: data.turno, dia: new Date().toDateString() }));
      } catch {}
      window.location.href = `/turno/${data.id}`;
    } catch (err) {
      toast(err.message, true);
      btnConfirmar.disabled = false;
      btnConfirmar.classList.remove('cargando');
    }
  });

  pintarResumen();
})();
