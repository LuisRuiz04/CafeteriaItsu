const os = require('os');

const VIRTUAL = /vmware|virtualbox|vbox|vethernet|wsl|hyper-v|docker|bluetooth|tailscale|zerotier|hamachi/i;

function todasLasIps() {
  const lista = [];
  for (const [nombre, redes] of Object.entries(os.networkInterfaces())) {
    for (const red of redes) {
      if (red.family === 'IPv4' && !red.internal) lista.push({ nombre, ip: red.address });
    }
  }
  return lista;
}

function ipPrincipal() {
  const todas = todasLasIps();
  const reales = todas.filter(r => !VIRTUAL.test(r.nombre));
  const candidatas = reales.length ? reales : todas;
  const elegida =
    candidatas.find(r => /wi-?fi|wlan|inal/i.test(r.nombre)) ||
    candidatas.find(r => r.ip.startsWith('192.168.')) ||
    candidatas.find(r => r.ip.startsWith('10.')) ||
    candidatas[0];
  return elegida ? elegida.ip : 'localhost';
}

module.exports = { ipPrincipal, todasLasIps };
