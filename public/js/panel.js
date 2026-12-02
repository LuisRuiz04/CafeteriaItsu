(() => {
  const CADA_MS = 3000;
  const columnas = {
    pendiente: document.getElementById('colPendiente'),
    preparacion: document.getElementById('colPreparacion'),
    listo: document.getElementById('colListo'),
  };
  const contadores = {
    pendiente: document.getElementById('cntPendiente'),
    preparacion: document.getElementById('cntPreparacion'),
    listo: document.getElementById('cntListo'),
  };
  const BOTON = {
    pendiente: { texto: '🔥 Preparar', siguiente: 'preparacion' },
    preparacion: { texto: '✅ Marcar listo', siguiente: 'listo' },
    listo: { texto: '🤝 Recogido', siguiente: 'entregado' },
  };
  const VACIO = {
    pendiente: ['☕', 'Esperando pedidos…'],
    preparacion: ['👨‍🍳', 'Nada en preparación'],
    listo: ['🎉', 'Aún no hay pedidos listos'],
  };

  const tarjetas = new Map();
  let primeraCarga = true;

  const toastEl = document.getElementById('toast');
  let toastTimer;
  function toast(msg, error = false) {
    toastEl.textContent = msg;
    toastEl.classList.toggle('error', error);
    toastEl.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2600);
  }

  function hace(fechaIso) {
    const min = Math.floor((Date.now() - new Date(fechaIso).getTime()) / 60000);
    if (min < 1) return 'justo ahora';
    if (min < 60) return `hace ${min} min`;
    return `hace ${Math.floor(min / 60)} h ${min % 60} min`;
  }

  function contarHasta(el, valor) {
    const desde = Number(el.dataset.valor || 0);
    if (desde === valor) return;
    el.dataset.valor = valor;
    const inicio = performance.now();
    const paso = (ahora) => {
      const t = Math.min((ahora - inicio) / 600, 1);
      el.textContent = Math.round(desde + (valor - desde) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
    el.classList.remove('cambio'); void el.offsetWidth; el.classList.add('cambio');
  }

  function crearTarjeta(p) {
    const el = document.createElement('article');
    el.className = 'pedido';
    el.dataset.id = p.id;
    el.innerHTML = `
      <div class="pedido-cabecera">
        <div class="pedido-turno"><small>Turno</small><span></span></div>
        <div class="pedido-meta">
          <span class="pedido-nombre"></span>
          <span class="pedido-tiempo"></span>
        </div>
      </div>
      <ul class="pedido-items"></ul>
      <button class="pedido-btn"></button>`;
    el.querySelector('.pedido-turno span').textContent = p.turno;
    el.querySelector('.pedido-nombre').textContent = p.nombre;
    const ul = el.querySelector('.pedido-items');
    p.detalle.forEach(d => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="pi-emoji"></span><span class="pi-cant"></span><span class="pi-nombre"></span>';
      li.querySelector('.pi-emoji').textContent = d.emoji;
      li.querySelector('.pi-cant').textContent = d.cantidad + '×';
      li.querySelector('.pi-nombre').textContent = d.nombre;
      ul.appendChild(li);
    });
    el.querySelector('.pedido-btn').addEventListener('click', () => avanzar(p.id, el));
    return el;
  }

  function aplicarEstado(el, estado) {
    el.dataset.estado = estado;
    const btn = el.querySelector('.pedido-btn');
    if (BOTON[estado]) {
      btn.textContent = BOTON[estado].texto;
      btn.hidden = false;
      btn.disabled = false;
    } else {
      btn.hidden = true;
    }
  }

  function moverA(el, estado, animar) {
    const col = columnas[estado];
    if (estado === 'listo') col.prepend(el); else col.appendChild(el);
    if (animar) {
      el.classList.remove('entrando', 'nuevo'); void el.offsetWidth;
      el.classList.add('entrando');
    }
  }

  async function avanzar(id, el) {
    const siguiente = BOTON[el.dataset.estado] && BOTON[el.dataset.estado].siguiente;
    if (!siguiente) return;
    const btn = el.querySelector('.pedido-btn');
    btn.disabled = true;
    el.classList.add('saliendo');
    try {
      const res = await fetch(`/api/pedidos/${id}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: siguiente }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      await new Promise(r => setTimeout(r, 250));
      if (siguiente === 'entregado') {
        el.classList.remove('saliendo');
        el.classList.add('recogido');
        setTimeout(() => { el.remove(); tarjetas.delete(id); actualizarContadores(); }, 450);
        toast(`🤝 Turno ${el.querySelector('.pedido-turno span').textContent} entregado`);
        return;
      }
      el.classList.remove('saliendo');
      tarjetas.get(id).estado = siguiente;
      aplicarEstado(el, siguiente);
      moverA(el, siguiente, true);
      actualizarContadores();
    } catch (err) {
      el.classList.remove('saliendo');
      btn.disabled = false;
      toast(err.message, true);
    }
  }

  function mostrarVacios() {
    for (const [estado, col] of Object.entries(columnas)) {
      let vacio = col.querySelector('.col-vacia');
      const hayPedidos = col.querySelector('.pedido');
      if (!hayPedidos && !vacio) {
        vacio = document.createElement('div');
        vacio.className = 'col-vacia';
        vacio.innerHTML = '<span></span><p></p>';
        vacio.querySelector('span').textContent = VACIO[estado][0];
        vacio.querySelector('p').textContent = VACIO[estado][1];
        col.appendChild(vacio);
      } else if (hayPedidos && vacio) {
        vacio.remove();
      }
    }
  }

  function actualizarContadores() {
    const cuenta = { pendiente: 0, preparacion: 0, listo: 0 };
    for (const { estado } of tarjetas.values()) if (cuenta[estado] !== undefined) cuenta[estado]++;
    for (const k of Object.keys(cuenta)) contadores[k].textContent = cuenta[k];
    contarHasta(document.getElementById('statEspera'), cuenta.pendiente + cuenta.preparacion);
    contarHasta(document.getElementById('statListos'), cuenta.listo);
    mostrarVacios();
  }

  async function cargar() {
    try {
      const res = await fetch('/api/pedidos');
      if (!res.ok) throw new Error();
      const pedidos = await res.json();
      const vistos = new Set();
      let nuevos = 0;

      pedidos.forEach((p, i) => {
        vistos.add(p.id);
        const guardada = tarjetas.get(p.id);
        if (!guardada) {
          const el = crearTarjeta(p);
          aplicarEstado(el, p.estado);
          el.style.animationDelay = primeraCarga ? `${i * 70}ms` : '0ms';
          moverA(el, p.estado, false);
          el.classList.add(primeraCarga ? 'entrando' : 'nuevo');
          tarjetas.set(p.id, { el, estado: p.estado });
          if (!primeraCarga) nuevos++;
        } else if (guardada.estado !== p.estado) {
          guardada.estado = p.estado;
          aplicarEstado(guardada.el, p.estado);
          moverA(guardada.el, p.estado, true);
        }
        tarjetas.get(p.id).el.querySelector('.pedido-tiempo').textContent = '⏱ ' + hace(p.fecha);
      });

      for (const [id, t] of tarjetas) {
        if (!vistos.has(id)) { t.el.remove(); tarjetas.delete(id); }
      }

      if (nuevos > 0) toast(nuevos === 1 ? '🛎️ ¡Nuevo pedido!' : `🛎️ ¡${nuevos} pedidos nuevos!`);
      primeraCarga = false;
      actualizarContadores();
    } catch {
      toast('Sin conexión con el servidor', true);
    }
  }

  const reloj = document.getElementById('reloj');
  const tic = () => { reloj.textContent = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }); };
  tic(); setInterval(tic, 10000);

  cargar();
  setInterval(cargar, CADA_MS);
})();
