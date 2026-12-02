const ECC_POR_BLOQUE = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const NUM_BLOQUES = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const FORMATO_ECC_M = 0;

function multiplicar(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 0xff;
}

function divisorRS(grado) {
  const res = new Array(grado - 1).fill(0);
  res.push(1);
  let raiz = 1;
  for (let i = 0; i < grado; i++) {
    for (let j = 0; j < res.length; j++) {
      res[j] = multiplicar(res[j], raiz);
      if (j + 1 < res.length) res[j] ^= res[j + 1];
    }
    raiz = multiplicar(raiz, 0x02);
  }
  return res;
}

function residuoRS(datos, divisor) {
  const res = divisor.map(() => 0);
  for (const b of datos) {
    const factor = b ^ res.shift();
    res.push(0);
    divisor.forEach((coef, i) => { res[i] ^= multiplicar(coef, factor); });
  }
  return res;
}

function modulosDatos(ver) {
  let res = (16 * ver + 128) * ver + 64;
  if (ver >= 2) {
    const n = Math.floor(ver / 7) + 2;
    res -= (25 * n - 10) * n - 55;
    if (ver >= 7) res -= 36;
  }
  return res;
}

const capacidad = (ver) => Math.floor(modulosDatos(ver) / 8) - ECC_POR_BLOQUE[ver] * NUM_BLOQUES[ver];

function posicionesAlineacion(ver, tam) {
  if (ver === 1) return [];
  const n = Math.floor(ver / 7) + 2;
  const paso = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
  const res = [6];
  for (let pos = tam - 7; res.length < n; pos -= paso) res.splice(1, 0, pos);
  return res;
}

const bit = (x, i) => ((x >>> i) & 1) !== 0;

function generarMatriz(texto) {
  const bytes = [...Buffer.from(texto, 'utf8')];
  let ver = 1;
  while (ver <= 10 && 4 + 8 + bytes.length * 8 > capacidad(ver) * 8) ver++;
  if (ver > 10) throw new Error('Texto demasiado largo para el QR');

  const bits = [];
  const agregar = (valor, largo) => { for (let i = largo - 1; i >= 0; i--) bits.push((valor >>> i) & 1); };
  agregar(0x4, 4);
  agregar(bytes.length, 8);
  bytes.forEach(b => agregar(b, 8));
  const capBits = capacidad(ver) * 8;
  agregar(0, Math.min(4, capBits - bits.length));
  agregar(0, (8 - (bits.length % 8)) % 8);
  for (let relleno = 0xec; bits.length < capBits; relleno ^= 0xec ^ 0x11) agregar(relleno, 8);

  const datos = [];
  for (let i = 0; i < bits.length; i += 8) datos.push(parseInt(bits.slice(i, i + 8).join(''), 2));

  const numBloques = NUM_BLOQUES[ver];
  const eccLen = ECC_POR_BLOQUE[ver];
  const totales = Math.floor(modulosDatos(ver) / 8);
  const cortos = numBloques - (totales % numBloques);
  const largoCorto = Math.floor(totales / numBloques);
  const divisor = divisorRS(eccLen);
  const bloques = [];
  for (let i = 0, k = 0; i < numBloques; i++) {
    const dat = datos.slice(k, k + largoCorto - eccLen + (i < cortos ? 0 : 1));
    k += dat.length;
    const ecc = residuoRS(dat, divisor);
    if (i < cortos) dat.push(0);
    bloques.push(dat.concat(ecc));
  }
  const final = [];
  for (let i = 0; i < bloques[0].length; i++) {
    bloques.forEach((b, j) => { if (i !== largoCorto - eccLen || j >= cortos) final.push(b[i]); });
  }

  const tam = ver * 4 + 17;
  const mod = Array.from({ length: tam }, () => new Array(tam).fill(false));
  const fijo = Array.from({ length: tam }, () => new Array(tam).fill(false));
  const fijar = (x, y, oscuro) => { mod[y][x] = oscuro; fijo[y][x] = true; };

  for (let i = 0; i < tam; i++) { fijar(6, i, i % 2 === 0); fijar(i, 6, i % 2 === 0); }

  for (const [cx, cy] of [[3, 3], [tam - 4, 3], [3, tam - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        const x = cx + dx, y = cy + dy;
        if (x >= 0 && x < tam && y >= 0 && y < tam) fijar(x, y, d !== 2 && d !== 4);
      }
    }
  }

  const alin = posicionesAlineacion(ver, tam);
  const n = alin.length;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          fijar(alin[i] + dx, alin[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
  }

  const dibujarFormato = (mascara) => {
    const dato = (FORMATO_ECC_M << 3) | mascara;
    let r = dato;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((dato << 10) | r) ^ 0x5412;
    for (let i = 0; i <= 5; i++) fijar(8, i, bit(b, i));
    fijar(8, 7, bit(b, 6));
    fijar(8, 8, bit(b, 7));
    fijar(7, 8, bit(b, 8));
    for (let i = 9; i < 15; i++) fijar(14 - i, 8, bit(b, i));
    for (let i = 0; i < 8; i++) fijar(tam - 1 - i, 8, bit(b, i));
    for (let i = 8; i < 15; i++) fijar(8, tam - 15 + i, bit(b, i));
    fijar(8, tam - 8, true);
  };
  dibujarFormato(0);

  if (ver >= 7) {
    let r = ver;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const b = (ver << 12) | r;
    for (let i = 0; i < 18; i++) {
      const a = tam - 11 + (i % 3), c = Math.floor(i / 3);
      fijar(a, c, bit(b, i));
      fijar(c, a, bit(b, i));
    }
  }

  let i = 0;
  for (let der = tam - 1; der >= 1; der -= 2) {
    if (der === 6) der = 5;
    for (let v = 0; v < tam; v++) {
      for (let j = 0; j < 2; j++) {
        const x = der - j;
        const y = ((der + 1) & 2) === 0 ? tam - 1 - v : v;
        if (!fijo[y][x] && i < final.length * 8) {
          mod[y][x] = bit(final[i >>> 3], 7 - (i & 7));
          i++;
        }
      }
    }
  }

  const condiciones = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];
  const aplicarMascara = (m) => {
    for (let y = 0; y < tam; y++) {
      for (let x = 0; x < tam; x++) {
        if (!fijo[y][x] && condiciones[m](x, y)) mod[y][x] = !mod[y][x];
      }
    }
  };

  const penalizacion = () => {
    let p = 0;
    const lineas = [];
    for (let k = 0; k < tam; k++) {
      lineas.push(mod[k].map(v => (v ? 1 : 0)).join(''));
      lineas.push(mod.map(f => (f[k] ? 1 : 0)).join(''));
    }
    for (const l of lineas) {
      for (const m of l.match(/0{5,}|1{5,}/g) || []) p += 3 + m.length - 5;
      for (const patron of ['10111010000', '00001011101']) {
        for (let k = l.indexOf(patron); k !== -1; k = l.indexOf(patron, k + 1)) p += 40;
      }
    }
    let oscuros = 0;
    for (let y = 0; y < tam; y++) {
      for (let x = 0; x < tam; x++) {
        if (mod[y][x]) oscuros++;
        if (x < tam - 1 && y < tam - 1) {
          const c = mod[y][x];
          if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3;
        }
      }
    }
    const total = tam * tam;
    p += (Math.ceil(Math.abs(oscuros * 20 - total * 10) / total) - 1) * 10;
    return p;
  };

  let mejor = 0, minimo = Infinity;
  for (let m = 0; m < 8; m++) {
    aplicarMascara(m);
    dibujarFormato(m);
    const p = penalizacion();
    if (p < minimo) { minimo = p; mejor = m; }
    aplicarMascara(m);
  }
  aplicarMascara(mejor);
  dibujarFormato(mejor);
  return mod;
}

function qrSvg(texto, margen = 3) {
  const mod = generarMatriz(texto);
  const tam = mod.length + margen * 2;
  let ruta = '';
  mod.forEach((fila, y) => fila.forEach((oscuro, x) => {
    if (oscuro) ruta += `M${x + margen} ${y + margen}h1v1h-1z`;
  }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tam} ${tam}" shape-rendering="crispEdges">` +
    `<rect width="${tam}" height="${tam}" fill="#fff"/><path d="${ruta}" fill="#000"/></svg>`;
}

module.exports = { qrSvg, generarMatriz };
