(() => {
  const cont = document.getElementById('turno');
  const pedidoId = cont.dataset.id;
  const numero = document.getElementById('numero');
  const final = Number(numero.dataset.turno);
  const ORDEN = ['pendiente', 'preparacion', 'listo'];
  const TEXTOS = {
    pendiente: 'Tu pedido fue recibido y está en la fila.',
    preparacion: '¡Ya están preparando tu pedido! 🔥',
    listo: '¡Tu pedido está listo! Pasa a recogerlo 🎉',
  };
  let estadoActual = cont.dataset.estado;

  const inicio = performance.now();
  function contar(ahora) {
    const t = Math.min((ahora - inicio) / 1200, 1);
    numero.textContent = Math.round(final * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(contar);
  }
  numero.textContent = '0';
  setTimeout(() => requestAnimationFrame(contar), 500);

  const canvas = document.getElementById('confeti');
  const ctx = canvas.getContext('2d');
  const colores = ['#d98a3d', '#f3b562', '#2fb67c', '#e0525b', '#4a2c1a', '#ffd9a0'];
  let piezas = [];
  let animando = false;

  function ajustar() {
    canvas.width = window.innerWidth * devicePixelRatio;
    canvas.height = window.innerHeight * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }
  ajustar();
  window.addEventListener('resize', ajustar);

  function lanzar(cantidad = 140) {
    const w = window.innerWidth;
    for (let i = 0; i < cantidad; i++) {
      piezas.push({
        x: w / 2 + (Math.random() - .5) * 80, y: window.innerHeight * .35,
        vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4,
        tam: Math.random() * 8 + 5, giro: Math.random() * Math.PI, vgiro: (Math.random() - .5) * .3,
        color: colores[Math.floor(Math.random() * colores.length)], vida: 0,
      });
    }
    if (!animando) { animando = true; requestAnimationFrame(dibujar); }
  }

  function dibujar() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    piezas.forEach(p => {
      p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.giro += p.vgiro; p.vida++;
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.giro);
      ctx.globalAlpha = Math.max(0, 1 - p.vida / 160);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.tam / 2, -p.tam / 4, p.tam, p.tam / 2);
      ctx.restore();
    });
    piezas = piezas.filter(p => p.y < window.innerHeight + 20 && p.vida < 160);
    if (piezas.length) requestAnimationFrame(dibujar);
    else { animando = false; ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); }
  }

  function pintarEstado(estado, animar) {
    const idx = ORDEN.indexOf(estado);
    document.querySelectorAll('.paso').forEach((p, i) => {
      p.classList.toggle('hecho', i < idx);
      p.classList.toggle('actual', i === idx);
    });
    document.getElementById('barraLlena').style.width = `${(idx / (ORDEN.length - 1)) * 100}%`;
    const texto = document.getElementById('estadoTexto');
    texto.textContent = TEXTOS[estado] || '';
    if (animar) { texto.classList.remove('cambio'); void texto.offsetWidth; texto.classList.add('cambio'); }

    const listo = estado === 'listo';
    document.body.classList.toggle('turno-listo', listo);
    document.getElementById('titulo').textContent = listo ? '¡Tu pedido está listo!' : '¡Pedido registrado!';
    document.getElementById('nota').textContent = listo
      ? 'Muestra tu número de turno en el mostrador.'
      : 'Esta página se actualiza sola. Te avisamos aquí cuando esté listo.';
  }

  function celebrarListo() {
    lanzar(200);
    if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 500]);
    document.title = '✅ ¡Pedido listo! · Cafetería ITSU';
  }

  function despedir() {
    try { localStorage.removeItem('cafeteria_itsu_turno'); } catch {}
    document.getElementById('despedida').classList.add('visible');
    setTimeout(() => { window.location.href = '/'; }, 5000);
  }

  if (estadoActual === 'entregado') {
    pintarEstado('listo', false);
    despedir();
  } else {
    pintarEstado(estadoActual, false);
    setTimeout(() => (estadoActual === 'listo' ? celebrarListo() : lanzar()), 450);
  }

  async function revisar() {
    try {
      const res = await fetch(`/api/turno/${pedidoId}`, { cache: 'no-store' });
      if (!res.ok) return;
      const { estado } = await res.json();
      if (estado === estadoActual) return;
      estadoActual = estado;
      if (estado === 'entregado') {
        clearInterval(intervalo);
        pintarEstado('listo', false);
        despedir();
        return;
      }
      pintarEstado(estado, true);
      if (estado === 'listo') celebrarListo();
    } catch {}
  }
  const intervalo = setInterval(revisar, 4000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) revisar(); });
})();
