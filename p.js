/* Scale Edits: página pública da proposta (p.html?t=TOKEN).
   Fala com o banco só por 3 funções públicas: proposta_publica, proposta_vista e proposta_aprovar.
   Nenhum dado chega por outra rota. Todo texto vindo do banco entra como texto (nunca como HTML).
   O Pix "copia e cola" (BR Code) e o QR Code são gerados aqui, sem serviço externo. */
'use strict';

(function () {
  /* ======================================================================
     Pix: BR Code (padrão EMV do Banco Central) com CRC16-CCITT
     ====================================================================== */

  /* CRC16/CCITT-FALSE: polinômio 0x1021, início 0xFFFF, sem reflexão, sem XOR final.
     Calculado sobre o payload inteiro, incluindo "6304". */
  function crc16(texto) {
    const bytes = new TextEncoder().encode(texto);
    let crc = 0xffff;
    for (const b of bytes) {
      crc ^= b << 8;
      for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  function campo(id, valor) {
    const tam = new TextEncoder().encode(valor).length;
    if (tam > 99) throw new Error(`Campo ${id} do Pix passou de 99 caracteres.`);
    return id + String(tam).padStart(2, '0') + valor;
  }

  /* Nome e cidade: sem acento, só letras, números e espaço (o leitor do banco espera ASCII). */
  function asciiSimples(s, max) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^A-Za-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();
  }

  /* Chave Pix: e-mail em minúsculas, chave aleatória como está, telefone +55..., CPF/CNPJ só dígitos. */
  function normalizarChave(chave) {
    const c = String(chave || '').trim();
    if (!c) return '';
    if (c.includes('@')) return c.toLowerCase();
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c)) return c.toLowerCase();
    const digitos = c.replace(/\D/g, '');
    if (c.startsWith('+')) return '+' + digitos;
    if (/[()]/.test(c) && (digitos.length === 10 || digitos.length === 11)) return '+55' + digitos;
    if (/^\d[\d.\-/ ]*$/.test(c)) return digitos;
    return c;
  }

  function brcode({ chave, nome, cidade, valor, txid }) {
    const k = normalizarChave(chave);
    if (!k) throw new Error('Sem chave Pix.');
    const nm = asciiSimples(nome, 25) || 'RECEBEDOR';
    const cd = asciiSimples(cidade, 15) || 'BRASIL';
    const v = Number(valor);
    const id = (String(txid || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25)) || '***';
    let p = campo('00', '01')
      + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', k))
      + campo('52', '0000')
      + campo('53', '986')
      + (Number.isFinite(v) && v > 0 ? campo('54', v.toFixed(2)) : '')
      + campo('58', 'BR')
      + campo('59', nm)
      + campo('60', cd)
      + campo('62', campo('05', id))
      + '6304';
    return p + crc16(p);
  }

  /* ======================================================================
     QR Code (ISO/IEC 18004), modo byte, correção M. Implementação própria e enxuta.
     ====================================================================== */
  const QR_ECC_POR_BLOCO_M = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
  const QR_BLOCOS_M = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];

  function qrModulosBrutos(ver) {
    let r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      const n = Math.floor(ver / 7) + 2;
      r -= (25 * n - 10) * n - 55;
      if (ver >= 7) r -= 36;
    }
    return r;
  }
  const qrCodewordsDados = (ver) => Math.floor(qrModulosBrutos(ver) / 8) - QR_ECC_POR_BLOCO_M[ver] * QR_BLOCOS_M[ver];

  function gfMul(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xff;
  }
  function rsDivisor(grau) {
    const r = new Array(grau).fill(0);
    r[grau - 1] = 1;
    let raiz = 1;
    for (let i = 0; i < grau; i++) {
      for (let j = 0; j < grau; j++) {
        r[j] = gfMul(r[j], raiz);
        if (j + 1 < grau) r[j] ^= r[j + 1];
      }
      raiz = gfMul(raiz, 0x02);
    }
    return r;
  }
  function rsResto(dados, divisor) {
    const r = new Array(divisor.length).fill(0);
    for (const b of dados) {
      const f = b ^ r.shift();
      r.push(0);
      for (let i = 0; i < divisor.length; i++) r[i] ^= gfMul(divisor[i], f);
    }
    return r;
  }

  function qrPosicoesAlinhamento(ver) {
    if (ver === 1) return [];
    const n = Math.floor(ver / 7) + 2;
    const passo = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
    const r = [6];
    for (let pos = ver * 4 + 10; r.length < n; pos -= passo) r.splice(1, 0, pos);
    return r;
  }

  function qrGerar(texto) {
    const bytes = Array.from(new TextEncoder().encode(texto));
    let ver = 1;
    for (; ver <= 40; ver++) {
      const bitsContagem = ver <= 9 ? 8 : 16;
      if (4 + bitsContagem + bytes.length * 8 <= qrCodewordsDados(ver) * 8) break;
    }
    if (ver > 40) throw new Error('Texto grande demais para QR Code.');
    const bitsContagem = ver <= 9 ? 8 : 16;
    const cap = qrCodewordsDados(ver) * 8;

    // Fluxo de bits: modo byte (0100), contagem, dados, terminador, alinhamento e preenchimento.
    const bits = [];
    const poe = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
    poe(0b0100, 4);
    poe(bytes.length, bitsContagem);
    for (const b of bytes) poe(b, 8);
    poe(0, Math.min(4, cap - bits.length));
    poe(0, (8 - (bits.length % 8)) % 8);
    for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) poe(pad, 8);
    const dados = [];
    for (let i = 0; i < bits.length; i += 8) dados.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

    // Blocos com correção Reed-Solomon, depois intercalados.
    const nBlocos = QR_BLOCOS_M[ver];
    const eccLen = QR_ECC_POR_BLOCO_M[ver];
    const brutos = Math.floor(qrModulosBrutos(ver) / 8);
    const nCurtos = nBlocos - (brutos % nBlocos);
    const lenCurto = Math.floor(brutos / nBlocos);
    const div = rsDivisor(eccLen);
    const blocos = [];
    for (let i = 0, k = 0; i < nBlocos; i++) {
      const d = dados.slice(k, k + lenCurto - eccLen + (i < nCurtos ? 0 : 1));
      k += d.length;
      const ecc = rsResto(d, div);
      if (i < nCurtos) d.push(0);
      blocos.push(d.concat(ecc));
    }
    const final = [];
    for (let i = 0; i < blocos[0].length; i++) {
      for (let j = 0; j < blocos.length; j++) {
        if (i !== lenCurto - eccLen || j >= nCurtos) final.push(blocos[j][i]);
      }
    }

    // Matriz e padrões fixos.
    const tam = ver * 4 + 17;
    const mod = Array.from({ length: tam }, () => new Array(tam).fill(false));
    const fixo = Array.from({ length: tam }, () => new Array(tam).fill(false));
    const fx = (x, y, escuro) => { mod[y][x] = escuro; fixo[y][x] = true; };
    for (let i = 0; i < tam; i++) { fx(6, i, i % 2 === 0); fx(i, 6, i % 2 === 0); }
    const localizador = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx, y = cy + dy;
          if (x < 0 || x >= tam || y < 0 || y >= tam) continue;
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          fx(x, y, d !== 2 && d !== 4);
        }
      }
    };
    localizador(3, 3); localizador(tam - 4, 3); localizador(3, tam - 4);
    const al = qrPosicoesAlinhamento(ver);
    for (let i = 0; i < al.length; i++) {
      for (let j = 0; j < al.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) continue;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) fx(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }
    const bit = (v, i) => ((v >>> i) & 1) !== 0;
    const desenhaFormato = (mascara) => {
      const d = (0 << 3) | mascara; // correção M = 00
      let r = d;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412;
      for (let i = 0; i <= 5; i++) fx(8, i, bit(b, i));
      fx(8, 7, bit(b, 6)); fx(8, 8, bit(b, 7)); fx(7, 8, bit(b, 8));
      for (let i = 9; i < 15; i++) fx(14 - i, 8, bit(b, i));
      for (let i = 0; i < 8; i++) fx(tam - 1 - i, 8, bit(b, i));
      for (let i = 8; i < 15; i++) fx(8, tam - 15 + i, bit(b, i));
      fx(8, tam - 8, true);
    };
    desenhaFormato(0);
    if (ver >= 7) {
      let r = ver;
      for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      const b = (ver << 12) | r;
      for (let i = 0; i < 18; i++) {
        const a = tam - 11 + (i % 3), c = Math.floor(i / 3);
        fx(a, c, bit(b, i)); fx(c, a, bit(b, i));
      }
    }

    // Dados em zigue-zague.
    let i = 0;
    for (let dir = tam - 1; dir >= 1; dir -= 2) {
      if (dir === 6) dir = 5;
      for (let v = 0; v < tam; v++) {
        for (let j = 0; j < 2; j++) {
          const x = dir - j;
          const subindo = ((dir + 1) & 2) === 0;
          const y = subindo ? tam - 1 - v : v;
          if (!fixo[y][x] && i < final.length * 8) { mod[y][x] = bit(final[i >>> 3], 7 - (i & 7)); i++; }
        }
      }
    }

    // Máscara com menor penalidade.
    const inverte = (m, x, y) => {
      switch (m) {
        case 0: return (x + y) % 2 === 0;
        case 1: return y % 2 === 0;
        case 2: return x % 3 === 0;
        case 3: return (x + y) % 3 === 0;
        case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
        case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
        case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
        default: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
      }
    };
    const aplica = (m) => { for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) if (!fixo[y][x] && inverte(m, x, y)) mod[y][x] = !mod[y][x]; };
    const penalidade = () => {
      let p = 0, escuros = 0;
      const linha = (get) => {
        let run = 1;
        for (let k = 1; k <= tam; k++) {
          if (k < tam && get(k) === get(k - 1)) run++;
          else { if (run >= 5) p += 3 + (run - 5); run = 1; }
        }
        const padrao = [1, 0, 1, 1, 1, 0, 1];
        for (let k = 0; k + 7 <= tam; k++) {
          let casa = true;
          for (let t = 0; t < 7; t++) if ((get(k + t) ? 1 : 0) !== padrao[t]) { casa = false; break; }
          if (!casa) continue;
          const claro = (a, b) => { for (let t = a; t < b; t++) if (t >= 0 && t < tam && get(t)) return false; return true; };
          if (claro(k - 4, k) || claro(k + 7, k + 11)) p += 40;
        }
      };
      for (let y = 0; y < tam; y++) linha((x) => mod[y][x]);
      for (let x = 0; x < tam; x++) linha((y) => mod[y][x]);
      for (let y = 0; y < tam - 1; y++) {
        for (let x = 0; x < tam - 1; x++) {
          const c = mod[y][x];
          if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3;
        }
      }
      for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) if (mod[y][x]) escuros++;
      const total = tam * tam;
      p += Math.max(0, Math.ceil(Math.abs(escuros * 20 - total * 10) / total) - 1) * 10;
      return p;
    };
    let melhor = 0, menor = Infinity;
    for (let m = 0; m < 8; m++) {
      aplica(m); desenhaFormato(m);
      const p = penalidade();
      if (p < menor) { menor = p; melhor = m; }
      aplica(m);
    }
    aplica(melhor); desenhaFormato(melhor);
    return { tam, mod, versao: ver, mascara: melhor };
  }

  /* SVG do QR: módulos pretos sobre branco, 4 módulos de margem (zona de silêncio). */
  function qrSvg(texto, px) {
    const q = qrGerar(texto);
    const total = q.tam + 8;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${total} ${total}`);
    svg.setAttribute('width', px); svg.setAttribute('height', px);
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'QR Code do Pix');
    const fundo = document.createElementNS(ns, 'rect');
    fundo.setAttribute('width', total); fundo.setAttribute('height', total); fundo.setAttribute('fill', '#fff');
    svg.appendChild(fundo);
    let d = '';
    for (let y = 0; y < q.tam; y++) for (let x = 0; x < q.tam; x++) if (q.mod[y][x]) d += `M${x + 4},${y + 4}h1v1h-1z`;
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d); path.setAttribute('fill', '#000');
    svg.appendChild(path);
    return svg;
  }

  /* Exposto para o teste automático (teste/rodar_proposta.mjs). Não muda nada na página. */
  window.ScaleProposta = { crc16, brcode, normalizarChave, qrGerar };

  /* ======================================================================
     Página
     ====================================================================== */
  if (typeof document === 'undefined') return;
  const CFG = window.SCALE_HUB_CONFIG || {};
  const RAIZ = document.getElementById('proposta');
  if (!RAIZ) return;

  const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  /* Cria elemento. Filhos em texto viram nós de texto (nunca HTML). */
  function h(tag, attrs, ...filhos) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : String(v));
    }
    for (const f of filhos.flat()) {
      if (f === null || f === undefined || f === false || f === '') continue;
      el.append(f instanceof Node ? f : document.createTextNode(String(f)));
    }
    return el;
  }
  const txt = (v) => (v === null || v === undefined ? '' : String(v).trim());
  const lista = (v) => (Array.isArray(v) ? v : []);
  const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };

  /* Só http(s). Qualquer outra coisa (javascript:, data:) é descartada. */
  function urlSegura(u, soHttps) {
    try {
      const x = new URL(String(u || ''));
      if (x.protocol === 'https:' || (!soHttps && x.protocol === 'http:')) return x.href;
    } catch (e) { /* inválida */ }
    return '';
  }
  function dataLonga(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? `${Number(m[3])} de ${MESES[Number(m[2]) - 1]} de ${m[1]}` : '';
  }
  function dataHoraLocal(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
  }
  function telefoneWa(t) {
    let d = String(t || '').replace(/\D/g, '');
    if (d.length === 10 || d.length === 11) d = '55' + d;
    return d.length >= 12 ? d : '';
  }
  function primeiroNome(n) { return txt(n).split(/\s+/)[0] || ''; }
  function iniciais(n) {
    const p = txt(n).split(/\s+/).filter(Boolean);
    return ((p[0] || 'S')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
  }

  /* ---------- Chamada às funções públicas ---------- */
  function chaveDeServico(k) {
    if (/^sb_secret_/i.test(k)) return true;
    const partes = String(k).split('.');
    if (partes.length !== 3) return false;
    try { return JSON.parse(atob(partes[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'; } catch (e) { return false; }
  }
  async function rpc(fn, args) {
    const url = String(CFG.SUPABASE_URL || '').replace(/\/+$/, '');
    const chave = String(CFG.SUPABASE_ANON_KEY || '');
    if (!url || !chave || chaveDeServico(chave)) throw new Error('config');
    const cab = { apikey: chave, 'Content-Type': 'application/json', Accept: 'application/json' };
    if (/^eyJ/.test(chave)) cab.Authorization = `Bearer ${chave}`; // chave anon antiga (JWT)
    const r = await fetch(`${url}/rest/v1/rpc/${fn}`, {
      method: 'POST', headers: cab, body: JSON.stringify(args), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
    });
    if (!r.ok) throw new Error(`http ${r.status}`);
    const corpo = await r.text();
    return corpo ? JSON.parse(corpo) : null;
  }

  /* ---------- Estado ---------- */
  const TOKEN = new URLSearchParams(location.search).get('t') || '';
  let P = null;

  function naoEncontrada(msg) {
    document.body.dataset.estado = 'vazia';
    document.title = 'Proposta não encontrada · Scale Edits';
    RAIZ.replaceChildren(h('section', { class: 'vazia' },
      h('img', { src: 'marca/icone.svg', alt: '', width: 56, height: 56 }),
      h('h1', null, 'Proposta não encontrada'),
      h('p', null, msg || 'Confira se o link chegou inteiro. Se o problema continuar, peça um link novo para quem enviou.')));
  }

  /* ---------- Blocos ---------- */
  function cabecalho(numero, rotulo, titulo, apoio) {
    return h('header', { class: 'sec-cab' },
      h('p', { class: 'rotulo' }, numero ? h('span', { class: 'rotulo-num' }, numero) : null, rotulo),
      h('h2', null, titulo, apoio ? h('span', { class: 'apoio' }, apoio) : null));
  }

  function avatar(ed, classe) {
    const foto = urlSegura(ed.foto_url, true);
    return h('span', { class: `avatar ${classe || ''}` },
      foto ? h('img', { src: foto, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : h('span', { class: 'avatar-ini', 'aria-hidden': 'true' }, iniciais(ed.nome)));
  }

  function blocoCapa(p) {
    const ed = p.editor || {};
    const ficha = p.ficha || {};
    const meta = [dataHoraLocal(p.enviada_em), txt(ficha.tipo), txt(ficha.cidade)].filter(Boolean).join(' · ');
    const selo = { aprovada: 'Aprovada', paga: 'Paga', recusada: 'Encerrada' }[p.status];
    const indice = [['01', 'Mensagem', 'carta'], ['02', 'Trabalhos', 'prova'], ['03', 'Plano', 'entregas'], ['04', 'Valor', 'investimento']];
    return h('section', { class: 'capa', id: 'capa' },
      h('div', { class: 'capa-meta' }, meta ? h('span', null, meta) : null,
        p.validade ? h('span', null, `Válida até ${dataLonga(p.validade)}`) : null),
      h('div', { class: 'capa-corpo' },
        avatar(ed, 'avatar-capa'),
        h('p', { class: 'capa-de' }, h('span', { class: 'ponto', 'aria-hidden': 'true' }),
          ed.nome ? `Proposta de ${ed.nome}` : 'Proposta de edição de vídeo'),
        h('h1', { class: 'capa-ola' }, txt(p.cliente_nome) ? `Olá, ${txt(p.cliente_nome)}.` : 'Olá!'),
        txt(p.titulo) ? h('p', { class: 'capa-titulo' }, txt(p.titulo)) : null,
        selo ? h('span', { class: `selo selo-${p.status}` }, selo) : null,
        h('div', { class: 'capa-acoes' },
          h('a', { class: 'botao', href: '#carta' }, 'Ler a proposta'),
          h('span', { class: 'capa-dica' }, 'Escopo, prazo e valor em 3 minutos de leitura'))),
      h('nav', { class: 'indice', 'aria-label': 'Partes da proposta' },
        indice.filter(([, , alvo]) => alvo !== 'prova' || lista(p.trabalhos).length).map(([n, r, alvo]) => h('a', { href: `#${alvo}` }, h('span', { class: 'indice-num' }, n), r))));
  }

  function blocoCarta(p) {
    const ed = p.editor || {};
    const paragrafos = txt(p.carta).split(/\n{1,}/).map((s) => s.trim()).filter(Boolean);
    const objetivos = lista(p.objetivos).map(txt).filter(Boolean);
    const passos = lista(p.passos).map(txt).filter(Boolean);
    return h('section', { class: 'sec', id: 'carta' },
      cabecalho('01', 'Mensagem', 'Uma conversa antes dos números.'),
      h('div', { class: 'carta' },
        paragrafos.length ? paragrafos.map((t, i) => h('p', { class: i === 0 ? 'carta-abre' : '' }, t)) : null,
        h('div', { class: 'assina' }, avatar(ed, 'avatar-p'),
          h('span', null, h('strong', null, ed.nome || 'Scale Edits'), h('small', null, 'Edição de vídeo')))),
      objetivos.length || passos.length ? h('div', { class: 'duas' },
        objetivos.length ? h('div', { class: 'cartao' }, h('h3', null, 'O que eu entendi'),
          h('ul', { class: 'marcas' }, objetivos.map((o) => h('li', null, o)))) : null,
        passos.length ? h('div', { class: 'cartao' }, h('h3', null, 'Como eu faria'),
          h('ol', { class: 'passos' }, passos.map((o, i) => h('li', null, h('span', { class: 'passo-n' }, String(i + 1)), h('span', null, o))))) : null) : null);
  }

  function blocoFicha(p) {
    const f = p.ficha || {};
    const itens = [
      ['Entregas', num(f.entregas) > 0 ? `${num(f.entregas)} ${num(f.entregas) === 1 ? 'vídeo' : 'vídeos'}` : ''],
      ['Prazo', num(f.prazo_dias) > 0 ? `${num(f.prazo_dias)} dias` : ''],
      ['Tipo', txt(f.tipo)],
      ['Cidade', txt(f.cidade)],
      ['Revisões', `${num(p.rodadas)} ${num(p.rodadas) === 1 ? 'rodada' : 'rodadas'}`],
    ].filter(([, v]) => v);
    return h('section', { class: 'sec sec-ficha', id: 'ficha', 'aria-label': 'Ficha do projeto' },
      h('dl', { class: 'ficha' }, itens.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))));
  }

  function blocoProva(p) {
    const ed = p.editor || {};
    const trabalhos = lista(p.trabalhos).map((t) => ({ titulo: txt(t && t.titulo), url: urlSegura(t && t.url) })).filter((t) => t.url || t.titulo).slice(0, 3);
    if (!trabalhos.length) return null;
    return h('section', { class: 'sec', id: 'prova' },
      cabecalho('02', 'Trabalhos', `Quem vai editar${ed.nome ? `: ${primeiroNome(ed.nome)}` : ''}.`, trabalhos.length === 1 ? 'Um trabalho que conversa com o seu.' : `${trabalhos.length === 2 ? 'Dois' : 'Três'} trabalhos que conversam com o seu.`),
      h('div', { class: 'trabalhos' }, trabalhos.map((t, i) => {
        const dentro = [h('span', { class: 'trab-n' }, String(i + 1).padStart(2, '0')),
          h('span', { class: 'trab-tit' }, t.titulo || 'Trabalho'),
          t.url ? h('span', { class: 'trab-ver' }, 'Assistir ↗') : null];
        return t.url
          ? h('a', { class: 'trab', href: t.url, target: '_blank', rel: 'noopener noreferrer' }, dentro)
          : h('div', { class: 'trab' }, dentro);
      })));
  }

  function blocoEntregas(p) {
    const e = p.entregas || {};
    const itens = lista(e.itens).filter((x) => x && (txt(x.descricao) || num(x.qtd)));
    const inc = lista(e.incluido).map(txt).filter(Boolean);
    const nao = lista(e.nao_incluido).map(txt).filter(Boolean);
    return h('section', { class: 'sec', id: 'entregas' },
      cabecalho('03', 'Plano', 'O que você recebe.', 'Tudo por escrito, antes de começar.'),
      itens.map((x, i) => h('article', { class: 'entrega' },
        h('span', { class: 'entrega-idx', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
        h('h3', null, num(x.qtd) > 0 ? `${num(x.qtd)}× ${txt(x.descricao) || 'vídeo'}` : txt(x.descricao)),
        txt(x.specs) ? h('dl', { class: 'entrega-specs' }, h('dt', null, 'Formato'), h('dd', null, txt(x.specs))) : null)),
      inc.length || nao.length ? h('div', { class: 'duas incl' },
        inc.length ? h('div', { class: 'cartao' }, h('h3', { class: 'h-ok' }, 'Está incluído'), h('ul', { class: 'marcas' }, inc.map((t) => h('li', null, t)))) : null,
        nao.length ? h('div', { class: 'cartao' }, h('h3', { class: 'h-nao' }, 'Fica de fora'), h('ul', { class: 'tracos' }, nao.map((t) => h('li', null, t)))) : null) : null);
  }

  function blocoCronograma(p) {
    const etapas = lista(p.cronograma).filter((x) => x && txt(x.etapa));
    if (!etapas.length) return null;
    const total = etapas.reduce((a, x) => a + num(x.dias_uteis), 0);
    return h('section', { class: 'sec', id: 'cronograma' },
      cabecalho('', 'Cronograma', 'Como o tempo se divide.', total ? `${total} dias úteis do início à entrega.` : ''),
      h('ol', { class: 'linha-tempo' }, etapas.map((x) => h('li', null,
        h('div', { class: 'lt-cab' }, h('strong', null, txt(x.etapa)),
          num(x.dias_uteis) > 0 ? h('span', { class: 'lt-dias' }, `${num(x.dias_uteis)} ${num(x.dias_uteis) === 1 ? 'dia útil' : 'dias úteis'}`) : null),
        txt(x.voce_faz) ? h('p', { class: 'lt-voce' }, h('span', null, 'Sua parte: '), txt(x.voce_faz)) : null))));
  }

  function blocoRevisoes(p) {
    const n = num(p.rodadas);
    return h('section', { class: 'sec sec-rev', id: 'revisoes' },
      h('div', { class: 'rev' },
        h('span', { class: 'rev-num' }, String(n)),
        h('div', null,
          h('h3', null, n === 1 ? '1 rodada de ajustes incluída' : `${n} rodadas de ajustes incluídas`),
          h('p', null, 'Você assiste, pede o que quiser mudar e eu ajusto. Nada é dado como pronto sem o seu sim.'))));
  }

  function blocoInvestimento(p) {
    const sec = h('section', { class: 'sec', id: 'investimento' },
      cabecalho('04', 'Valor', 'Investimento.'));
    const f = p.ficha || {};
    const linhas = [
      ['Pagamento', txt(p.pagamento)],
      ['Prazo', num(f.prazo_dias) > 0 ? `${num(f.prazo_dias)} dias` : ''],
      ['Revisões', `${num(p.rodadas)} ${num(p.rodadas) === 1 ? 'rodada' : 'rodadas'}`],
      ['Validade', p.validade ? `até ${dataLonga(p.validade)}` : ''],
    ].filter(([, v]) => v);
    sec.append(h('div', { class: 'invest' },
      h('p', { class: 'invest-rot' }, 'Total do projeto'),
      h('p', { class: 'invest-total' }, BRL.format(num(p.valor))),
      h('dl', { class: 'invest-linhas' }, linhas.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))),
      h('div', { id: 'acao' }, acao(p))));
    return sec;
  }

  function linkWhats(p, texto) {
    const tel = telefoneWa(p.editor && p.editor.whatsapp);
    return tel ? `https://wa.me/${tel}?text=${encodeURIComponent(texto)}` : '';
  }

  function acao(p) {
    if (p.status === 'enviada' || p.status === 'visualizada') return formAprovar(p);
    if (p.status === 'recusada') return h('p', { class: 'aviso' }, 'Esta proposta foi encerrada. Para retomar, fale com quem enviou.');
    const quem = txt(p.aprovada_por);
    const quando = dataHoraLocal(p.aprovada_em);
    const partes = [h('p', { class: 'ok-aprov' }, h('span', { class: 'check', 'aria-hidden': 'true' }, '✓'),
      `Aprovada${quem ? ` por ${quem}` : ''}${quando ? ` em ${quando}` : ''}.`)];
    if (p.status === 'paga') {
      partes.push(h('p', { class: 'aviso aviso-ok' }, 'Pagamento confirmado. Obrigado! O trabalho segue no cronograma combinado.'));
      return h('div', null, partes);
    }
    partes.push(blocoPix(p));
    return h('div', null, partes);
  }

  function formAprovar(p) {
    const caixa = h('div', { class: 'aprovar' });
    const abrir = h('button', { class: 'botao botao-grande', type: 'button' }, 'Aprovar proposta');
    caixa.append(abrir, h('p', { class: 'nota' }, 'Ao aprovar, aparece o Pix para o pagamento.'));
    abrir.addEventListener('click', () => {
      const entrada = h('input', { id: 'nome-aprova', type: 'text', maxlength: 120, autocomplete: 'name', required: true, placeholder: 'Nome e sobrenome' });
      const erro = h('p', { class: 'erro', role: 'alert' });
      const confirmar = h('button', { class: 'botao botao-grande', type: 'submit' }, 'Confirmar aprovação');
      const form = h('form', { class: 'form-aprova', novalidate: true },
        h('label', { for: 'nome-aprova' }, 'Quem está aprovando?'), entrada, erro, confirmar,
        h('p', { class: 'nota' }, `Você aprova o escopo e o valor de ${BRL.format(num(p.valor))} descritos acima.`));
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const nome = entrada.value.replace(/\s+/g, ' ').trim();
        if (nome.length < 2) { erro.textContent = 'Escreva seu nome para aprovar.'; entrada.focus(); return; }
        erro.textContent = '';
        confirmar.disabled = true; confirmar.textContent = 'Aprovando…';
        try {
          const r = await rpc('proposta_aprovar', { p_token: TOKEN, p_nome: nome.slice(0, 120) });
          if (!r) { naoEncontrada(); return; }
          P = r;
          if (r.status !== 'aprovada' && r.status !== 'paga') throw new Error('não aprovou');
          renderizar();
          const alvo = document.getElementById('investimento');
          if (alvo) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch (e) {
          erro.textContent = 'Não deu para aprovar agora. Confira a internet e tente de novo.';
          confirmar.disabled = false; confirmar.textContent = 'Confirmar aprovação';
        }
      });
      caixa.replaceChildren(form);
      entrada.focus();
    });
    return caixa;
  }

  function blocoPix(p) {
    const wa = linkWhats(p, `Oi! Paguei a proposta "${txt(p.titulo) || 'de edição'}" pelo Pix. Segue o comprovante.`);
    if (!p.pix || !txt(p.pix.chave)) {
      return h('div', { class: 'pix' },
        h('p', null, 'O Pix para o pagamento chega pelo WhatsApp.'),
        wa ? h('a', { class: 'botao', href: linkWhats(p, `Oi! Aprovei a proposta "${txt(p.titulo) || 'de edição'}". Pode me mandar o Pix?`), target: '_blank', rel: 'noopener noreferrer' }, 'Pedir o Pix no WhatsApp') : null);
    }
    let codigo = '';
    try {
      codigo = brcode({ chave: p.pix.chave, nome: p.pix.nome, cidade: p.pix.cidade, valor: p.valor });
    } catch (e) {
      return h('div', { class: 'pix' }, h('p', null, 'Não deu para montar o Pix desta proposta. Fale pelo WhatsApp.'));
    }
    const area = h('textarea', { class: 'pix-codigo', readonly: true, rows: 4, 'aria-label': 'Pix copia e cola', spellcheck: 'false' });
    area.value = codigo;
    const copiar = h('button', { class: 'botao', type: 'button' }, 'Copiar código Pix');
    copiar.addEventListener('click', async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(codigo); ok = true; } catch (e) {
        area.focus(); area.select();
        try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      }
      copiar.textContent = ok ? 'Código copiado ✓' : 'Selecione e copie o código';
      setTimeout(() => { copiar.textContent = 'Copiar código Pix'; }, 2500);
    });
    let qr = null;
    try { qr = qrSvg(codigo, 220); } catch (e) { qr = null; }
    return h('div', { class: 'pix', id: 'pix' },
      h('h3', null, 'Pague com Pix'),
      h('p', { class: 'pix-valor' }, BRL.format(num(p.valor)), h('small', null, txt(p.pix.nome) ? ` para ${txt(p.pix.nome)}` : '')),
      h('div', { class: 'pix-grade' },
        qr ? h('div', { class: 'pix-qr' }, qr, h('small', null, 'Aponte a câmera do app do banco')) : null,
        h('div', { class: 'pix-copia' },
          h('label', null, 'Pix copia e cola'), area, copiar,
          wa ? h('a', { class: 'botao botao-sec', href: wa, target: '_blank', rel: 'noopener noreferrer' }, 'Já paguei, avisar no WhatsApp') : null)));
  }

  function renderizar() {
    const p = P;
    document.body.dataset.estado = p.status;
    document.title = `${txt(p.titulo) || 'Proposta'} · Scale Edits`;
    RAIZ.replaceChildren(...[
      blocoCapa(p), blocoCarta(p), blocoFicha(p), blocoProva(p),
      blocoEntregas(p), blocoCronograma(p), blocoRevisoes(p), blocoInvestimento(p),
    ].filter(Boolean));
  }

  async function iniciar() {
    if (!/^[A-Za-z0-9_-]{24,128}$/.test(TOKEN)) { naoEncontrada(); return; }
    try {
      P = await rpc('proposta_publica', { p_token: TOKEN });
    } catch (e) {
      if (e.message === 'config') { naoEncontrada(); return; }
      naoEncontrada('Não deu para abrir a proposta agora. Confira a internet e recarregue a página.');
      return;
    }
    if (!P || typeof P !== 'object' || !P.status) { naoEncontrada(); return; }
    renderizar();
    if (P.status === 'enviada') rpc('proposta_vista', { p_token: TOKEN }).catch(() => {});
  }

  iniciar();
})();
