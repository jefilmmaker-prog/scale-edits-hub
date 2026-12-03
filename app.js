/* Scale Edits Hub — dados no Supabase (fonte única), login por e-mail e senha, atualização ao vivo. */
'use strict';

/* ---------- Constantes ---------- */
const CFG = window.SCALE_HUB_CONFIG || {};
const PREF = 'scaleEditsHub.pref.v1'; // só preferência de interface (filtros e modo do quadro)
const ETAPAS = [
  ['bruto', 'Bruto recebido'], ['edicao', 'Em edição'], ['revisao', 'Revisão do cliente'], ['aprovado', 'Aprovado'],
];
const FUNIL = [['enviada', 'Proposta enviada'], ['conversa', 'Em conversa'], ['fechado', 'Fechado'], ['perdido', 'Perdido']];
const PRIORIDADES = [['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']];
const TIPOS_EVENTO = [['gravacao', 'Gravação'], ['captacao', 'Captação'], ['reuniao', 'Reunião'], ['outro', 'Outro']];
const STATUS_CLIENTE = [['ativo', 'Ativo'], ['cortesia', 'Cortesia / troca'], ['pausado', 'Pausado'], ['encerrado', 'Encerrado']];
const FILTRO_CLIENTES = [['ativo', 'Ativos'], ['cortesia', 'Cortesia / troca'], ['pausado', 'Pausados'], ['encerrado', 'Encerrados'], ['todos', 'Todos']];
const NOME_DONO = 'Jefferson';
const STATUS_LANC = [['pendente', 'Pendente'], ['pago', 'Pago']];

const ICONES = {
  painel: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  clientes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
  demandas: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>',
  pacotes: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  financeiro: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  funil: '<path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/>',
  capacidade: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/>',
};
/* Funil fora do menu desde 03/12/2026. As propostas continuam no banco. */
const VISOES = [
  ['painel', 'Painel'], ['clientes', 'Clientes'], ['demandas', 'Demandas'], ['pacotes', 'Pacotes'],
  ['financeiro', 'Financeiro'], ['calendario', 'Calendário'], ['capacidade', 'Capacidade'],
];
/* Visões que o editor não vê. */
const SO_DONO = new Set(['financeiro']);

/* Mapa entre o objeto do app (camelCase, igual ao backup) e a coluna do banco.
   Tipos: txt, data, data0, ref, int, num, num0, bool, json. Igual ao supabase/_comum.py. */
const MAPA = {
  pacotes: [['id', 'id', 'txt'], ['nome', 'nome', 'txt'], ['videos', 'videos', 'int'], ['rodadas', 'rodadas', 'int'], ['validade', 'validade', 'int']],
  clientes: [['id', 'id', 'txt'], ['nome', 'nome', 'txt'], ['instagram', 'instagram', 'txt'], ['whatsapp', 'whatsapp', 'txt'], ['email', 'email', 'txt'],
    ['nicho', 'nicho', 'txt'], ['inicio', 'inicio', 'data'], ['status', 'status', 'txt'], ['pacoteId', 'pacote_id', 'ref'], ['pacoteInicio', 'pacote_inicio', 'data'],
    ['videosUsados', 'videos_usados', 'int'], ['videosTotal', 'videos_total', 'int'], ['estilo', 'estilo', 'json'], ['pastaBruto', 'pasta_bruto', 'txt'],
    ['pastaEntrega', 'pasta_entrega', 'txt'], ['obs', 'obs', 'txt']],
  demandas: [['id', 'id', 'txt'], ['titulo', 'titulo', 'txt'], ['clienteId', 'cliente_id', 'ref'], ['prazo', 'prazo', 'data'], ['etapa', 'etapa', 'txt'],
    ['rodada', 'rodada', 'int'], ['limite', 'limite', 'int'], ['horas', 'horas', 'num'], ['prioridade', 'prioridade', 'txt'],
    ['obs', 'obs', 'txt'], ['criado', 'criado', 'data'], ['aprovadoEm', 'aprovado_em', 'data0'], ['baixouSaldo', 'baixou_saldo', 'bool'], ['pacoteFechado', 'pacote_fechado', 'bool']],
  lancamentos: [['id', 'id', 'txt'], ['clienteId', 'cliente_id', 'ref'], ['descricao', 'descricao', 'txt'], ['valor', 'valor', 'num'], ['vencimento', 'vencimento', 'data'],
    ['status', 'status', 'txt'], ['pagoEm', 'pago_em', 'data0']],
  eventos: [['id', 'id', 'txt'], ['titulo', 'titulo', 'txt'], ['tipo', 'tipo', 'txt'], ['data', 'data', 'data'], ['hora', 'hora', 'txt'], ['obs', 'obs', 'txt']],
  propostas: [['id', 'id', 'txt'], ['nome', 'nome', 'txt'], ['contato', 'contato', 'txt'], ['valor', 'valor', 'num0'], ['etapa', 'etapa', 'txt'], ['data', 'data', 'data'], ['obs', 'obs', 'txt']],
};
/* Dinheiro fica em tabelas separadas que só o dono lê (RLS). O editor nunca recebe esses campos. */
const VALOR_SEPARADO = {
  demandas: { tabela: 'demandas_valor', chave: 'demanda_id', tipo: 'num0' },
  pacotes: { tabela: 'pacotes_valor', chave: 'pacote_id', tipo: 'num' },
};
const TABELA_DE_VALOR = { demandas_valor: 'demandas', pacotes_valor: 'pacotes' };
const SO_DONO_TABELAS = new Set(['lancamentos', 'propostas']);
const MAPA_CONFIG = [['metaMensal', 'meta_mensal', 'num', 'config_financeiro'], ['metaSemanal', 'meta_semanal', 'int', 'config'], ['ultimoBackup', 'ultimo_backup', 'data0', 'config']];
const ENTIDADES = Object.keys(MAPA);
/* Colunas que só o banco escreve (regra do saldo, trigger em demandas). */
const SO_BANCO = { demandas: new Set(['aprovado_em', 'baixou_saldo', 'pacote_fechado']) };

/* ---------- Utilidades ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const rotulo = (lista, chave) => (lista.find((x) => x[0] === chave) || [chave, chave])[1];

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const moedaCompacta = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 });
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const fmtBRL = (v) => moeda.format(num(v));
const fmtHoras = (h) => `${decimal.format(num(h))} h`;

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hojeISO = () => iso(new Date());
const ehISO = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDias = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
const fmtData = (s) => { if (!ehISO(s)) return '—'; const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; };
const fmtDataCurta = (s) => { if (!ehISO(s)) return '—'; const [, m, d] = s.split('-'); return `${d}/${m}`; };
const inicioSemana = (s) => { const d = parseISO(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
const mesDe = (s) => (ehISO(s) ? s.slice(0, 7) : '');
const addMeses = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const nomeMes = (ym, longo = true) => {
  const [y, m] = ym.split('-').map(Number);
  const f = new Intl.DateTimeFormat('pt-BR', longo ? { month: 'long', year: 'numeric' } : { month: 'short' });
  const t = f.format(new Date(y, m - 1, 1)).replace('.', '');
  return longo ? t.charAt(0).toUpperCase() + t.slice(1) : t;
};

/* ---------- Conversão app <-> banco ---------- */
function paraBanco(v, tipo) {
  if (tipo === 'data' || tipo === 'data0') return ehISO(v) ? v : null;
  if (tipo === 'ref') return typeof v === 'string' && v.trim() ? v : null;
  if (tipo === 'int' || tipo === 'num' || tipo === 'num0') {
    if (v === null || v === undefined || v === '') return tipo === 'num0' ? null : 0;
    const n = Number(v);
    if (!Number.isFinite(n)) return tipo === 'num0' ? null : 0;
    return tipo === 'int' ? Math.round(n) : n;
  }
  if (tipo === 'bool') return !!v;
  if (tipo === 'json') return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  return v === null || v === undefined ? '' : String(v);
}
function doBanco(v, tipo) {
  if (tipo === 'data' || tipo === 'ref') return v || '';
  if (tipo === 'data0') return v || null;
  if (tipo === 'bool') return !!v;
  if (tipo === 'json') return v && typeof v === 'object' ? v : {};
  if ((tipo === 'int' || tipo === 'num') && (v === null || v === undefined)) return 0;
  if (tipo === 'int' || tipo === 'num' || tipo === 'num0') return v === null || v === undefined ? null : Number(v);
  return v ?? '';
}
function objDe(ent, linha) {
  const o = {};
  for (const [campo, col, tipo] of MAPA[ent]) o[campo] = doBanco(linha[col], tipo);
  if (ent === 'clientes') o.estilo = Object.assign({ fonte: '', lut: '', legenda: '', trilha: '', referencias: '', skills: '' }, o.estilo || {});
  return o;
}
function configDe(linha, tabela) {
  const o = {};
  for (const [campo, col, tipo, tab] of MAPA_CONFIG) if (tab === tabela) o[campo] = doBanco((linha || {})[col], tipo);
  return o;
}
function colunasGravaveis(ent) {
  const proibidas = SO_BANCO[ent] || new Set();
  return MAPA[ent].filter(([, col]) => !proibidas.has(col));
}
const valorVazio = (sep) => (sep.tipo === 'num' ? 0 : null);

/* ---------- Estado ---------- */
function estadoVazio() {
  return { config: { metaSemanal: 0, ultimoBackup: null }, clientes: [], pacotes: [], demandas: [], lancamentos: [], eventos: [], propostas: [] };
}
let S = estadoVazio();
let sb = null; // cliente Supabase
let EU = null; // { id, email, nome, papel }
let canal = null;
const ehDono = () => !!EU && EU.papel === 'dono';
const UI = Object.assign({
  visao: 'painel', clienteSel: null, clienteBusca: '', clienteStatus: 'ativo',
  demFiltro: '', demModo: 'kanban', calMes: hojeISO().slice(0, 7), finMes: hojeISO().slice(0, 7), finFiltro: 'mes',
}, lerPreferencias());

function lerPreferencias() {
  try {
    const p = JSON.parse(localStorage.getItem(PREF) || '{}');
    const ok = {};
    if (FILTRO_CLIENTES.some(([k]) => k === p.clienteStatus)) ok.clienteStatus = p.clienteStatus;
    if (p.demModo === 'kanban' || p.demModo === 'lista') ok.demModo = p.demModo;
    if (typeof p.demFiltro === 'string') ok.demFiltro = p.demFiltro;
    if (['mes', 'aberto', 'todos'].includes(p.finFiltro)) ok.finFiltro = p.finFiltro;
    return ok;
  } catch { return {}; }
}
function salvarPreferencias() {
  try { localStorage.setItem(PREF, JSON.stringify({ clienteStatus: UI.clienteStatus, demModo: UI.demModo, demFiltro: UI.demFiltro, finFiltro: UI.finFiltro })); } catch { /* sem preferência, sem problema */ }
}

/* ---------- Derivados ---------- */
const cliente = (id) => S.clientes.find((c) => c.id === id);
const nomeCliente = (id) => (cliente(id) ? cliente(id).nome : 'Sem cliente');
const pacote = (id) => S.pacotes.find((p) => p.id === id);
function saldo(c) { const t = num(c.videosTotal), u = num(c.videosUsados); return { t, u, r: Math.max(t - u, 0) }; }
function statusLanc(l) { if (l.status === 'pago') return 'pago'; return ehISO(l.vencimento) && l.vencimento < hojeISO() ? 'atrasado' : 'pendente'; }
function demandaAtrasada(d) { return d.etapa !== 'aprovado' && ehISO(d.prazo) && d.prazo < hojeISO(); }
/* Cliente em cortesia/troca: fora do faturamento, da meta e do "pacote acabando". */
function deCortesia(clienteId) { const c = cliente(clienteId); return !!c && c.status === 'cortesia'; }
function nomeClienteHTML(id) { return cliente(id) ? `<span class="nome-cliente">${esc(cliente(id).nome)}</span>` : '<span class="texto-sec">Sem cliente</span>'; }
function rodadaEstourada(d) { return num(d.rodada) > num(d.limite); }
function soma(lista, f) { return lista.reduce((a, x) => a + num(f(x)), 0); }
function receitaPaga(filtro) { return soma(S.lancamentos.filter((l) => l.status === 'pago' && filtro(l)), (l) => l.valor); }
function mesPagamento(l) { return mesDe(l.pagoEm) || mesDe(l.vencimento); }
function vencimentoPacote(c) { const p = pacote(c.pacoteId); return p && ehISO(c.pacoteInicio) && num(p.validade) > 0 ? addDias(c.pacoteInicio, num(p.validade)) : null; }

function tagStatusLanc(l) {
  const s = statusLanc(l);
  const cls = s === 'pago' ? 'ok' : s === 'atrasado' ? 'atrasado' : '';
  return `<span class="tag ${cls}">${s === 'pago' ? 'Pago' : s === 'atrasado' ? 'Atrasado' : 'Pendente'}</span>`;
}
function tagPrioridade(p) { return `<span class="tag ${p === 'alta' ? 'atencao' : ''}">${esc(rotulo(PRIORIDADES, p || 'media'))}</span>`; }
function tagStatusCliente(s) { return `<span class="tag ${s === 'ativo' ? 'ok' : ''}">${esc(rotulo(STATUS_CLIENTE, s || 'ativo'))}</span>`; }
function saudacao(d = new Date()) { const h = d.getHours(); return h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite'; }
function icone(nome) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome] || ''}</svg>`; }
function opcoesClientes(selecionado, comVazio = true, rotuloVazio = 'Selecione') {
  const ord = [...S.clientes].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  return (comVazio ? [['', rotuloVazio]] : []).concat(ord.map((c) => [c.id, c.nome]));
}
function primeiroNome() { return (EU && EU.nome ? EU.nome.trim().split(/\s+/)[0] : '') || NOME_DONO; }

/* ---------- Toast e confirmação ---------- */
function toast(msg, tipo = '') {
  const el = document.createElement('div');
  el.className = `toast ${tipo}`;
  el.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), tipo === 'erro' ? 8000 : 4200);
}
function confirmar(texto, rotuloOk = 'Excluir') {
  const dlg = $('#dlg-confirma');
  $('#dlg-confirma-texto').textContent = texto;
  $('#dlg-confirma-ok').textContent = rotuloOk;
  dlg.returnValue = '';
  dlg.showModal();
  return new Promise((res) => dlg.addEventListener('close', () => res(dlg.returnValue === 'sim'), { once: true }));
}

/* ---------- Gravação no Supabase ---------- */
function msgErro(error) {
  if (!error) return 'Erro desconhecido.';
  const m = String(error.message || error);
  if (error.code === '42501' || /row-level security|permission denied/i.test(m)) return 'Sem permissão para esta alteração.';
  if (error.code === 'PGRST116') return 'Nada foi salvo: sem permissão ou o registro não existe mais. Clique em Atualizar.';
  if (error.code === '23514') return `Valor inválido. (${m})`;
  if (error.code === '23503') return 'Referência inválida: o cliente ou pacote escolhido não existe mais. Clique em Atualizar.';
  if (error.code === '23505') return 'Já existe um registro com este id.';
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Sem conexão com o servidor. A alteração continua na tela; tente de novo.';
  return m;
}
const indicador = { salvando: 0, timer: null };
/* Alterações feitas na tela que o servidor recusou ou não recebeu. Ficam na tela até salvar. */
const pendentes = new Map(); // chave `${ent}:${id}` -> { ent, id, antigo }
function atualizarIndicador(texto) {
  const el = $('#indicador-salvo');
  if (!el) return;
  clearTimeout(indicador.timer);
  if (pendentes.size) {
    el.innerHTML = `<span class="cor-atrasado">${pendentes.size === 1 ? '1 alteração não salva' : `${pendentes.size} alterações não salvas`}</span>
      <button type="button" class="btn btn-sec btn-mini" data-topo="reenviar">Tentar de novo</button>`;
    return;
  }
  if (indicador.salvando) { el.textContent = 'Salvando…'; return; }
  if (texto === undefined) {
    /* Só limpa restos ("Salvando…" ou aviso de pendente já resolvido); "Salvo" some sozinho. */
    if (el.textContent !== 'Salvo') el.textContent = '';
    if (el.textContent) indicador.timer = setTimeout(() => { el.textContent = ''; }, 1500);
    return;
  }
  el.textContent = texto;
  if (texto) indicador.timer = setTimeout(() => { el.textContent = ''; }, 1500);
}
function trocarNoEstado(ent, obj) {
  const lista = S[ent];
  const i = lista.findIndex((x) => x.id === obj.id);
  /* A linha principal não traz o valor (tabela separada): mantém o que já estava na tela. */
  if (VALOR_SEPARADO[ent] && !('valor' in obj) && i >= 0 && 'valor' in lista[i]) obj.valor = lista[i].valor;
  if (i >= 0) lista[i] = obj; else lista.push(obj);
}
function tirarDoEstado(ent, id) { S[ent] = S[ent].filter((x) => x.id !== id); }
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* Grava um registro: insert se novo, update só das colunas que mudaram se já existe.
   Devolve { ok, obj }. Se falhar e `manterNaTela`, a alteração fica no estado marcada como pendente. */
async function gravar(ent, obj, antigo, { manterNaTela = false } = {}) {
  const cols = colunasGravaveis(ent);
  const linha = {};
  for (const [campo, col, tipo] of cols) {
    const v = paraBanco(obj[campo], tipo);
    if (!antigo || !igual(v, paraBanco(antigo[campo], tipo))) linha[col] = v;
  }
  /* Valor (só dono) vai para a tabela separada, depois da linha principal. */
  const sep = ehDono() ? VALOR_SEPARADO[ent] : null;
  const mudouValor = !!sep && obj.valor !== undefined
    && (!antigo || !igual(paraBanco(obj.valor, sep.tipo), paraBanco(antigo.valor, sep.tipo)));
  const mudouLinha = !antigo || Object.keys(linha).length > 0;
  if (!mudouLinha && !mudouValor) { pendentes.delete(`${ent}:${obj.id}`); atualizarIndicador(); return { ok: true, obj: antigo }; }
  indicador.salvando++; atualizarIndicador();
  let resp;
  try {
    if (!mudouLinha) resp = { data: null, error: null };
    else if (antigo) resp = await sb.from(ent).update(linha).eq('id', obj.id).select().single();
    else resp = await sb.from(ent).insert(Object.assign({ id: obj.id }, linha)).select().single();
  } catch (e) { resp = { error: e }; }
  if (!resp.error && mudouValor) {
    const base = resp.data ? objDe(ent, resp.data) : Object.assign({}, antigo);
    if (sep && antigo) base.valor = antigo.valor;
    let rv;
    try {
      rv = await sb.from(sep.tabela).upsert({ [sep.chave]: obj.id, valor: paraBanco(obj.valor, sep.tipo) }, { onConflict: sep.chave }).select().single();
    } catch (e) { rv = { error: e }; }
    indicador.salvando--;
    if (rv.error) {
      /* A linha principal salvou; só o valor ficou para trás. Fica na tela como não salvo. */
      toast(`Valor não salvo: ${msgErro(rv.error)}`, 'erro');
      pendentes.set(`${ent}:${obj.id}`, { ent, id: obj.id, antigo: Object.assign({}, base, { valor: antigo ? antigo.valor : valorVazio(sep) }) });
      const naTela = Object.assign({}, base, { valor: obj.valor });
      trocarNoEstado(ent, naTela);
      atualizarIndicador();
      return { ok: true, obj: naTela };
    }
    const novo = Object.assign(base, { valor: doBanco(rv.data.valor, sep.tipo) });
    pendentes.delete(`${ent}:${obj.id}`);
    trocarNoEstado(ent, novo);
    atualizarIndicador('Salvo');
    return { ok: true, obj: novo };
  }
  indicador.salvando--;
  if (resp.error) {
    toast(`Não salvou: ${msgErro(resp.error)}`, 'erro');
    if (manterNaTela) {
      const chave = `${ent}:${obj.id}`;
      const ja = pendentes.get(chave);
      pendentes.set(chave, { ent, id: obj.id, antigo: ja ? ja.antigo : antigo });
    }
    atualizarIndicador();
    return { ok: false };
  }
  const novo = objDe(ent, resp.data);
  if (sep && !antigo) novo.valor = valorVazio(sep);
  pendentes.delete(`${ent}:${obj.id}`);
  trocarNoEstado(ent, novo);
  atualizarIndicador('Salvo');
  return { ok: true, obj: S[ent].find((x) => x.id === novo.id) || novo };
}
async function apagar(ent, id) {
  indicador.salvando++; atualizarIndicador();
  let resp;
  try { resp = await sb.from(ent).delete().eq('id', id).select('id'); } catch (e) { resp = { error: e }; }
  indicador.salvando--;
  if (!resp.error && Array.isArray(resp.data) && resp.data.length === 0) resp.error = { code: 'PGRST116', message: 'nenhuma linha' };
  if (resp.error) { toast(`Não excluiu: ${msgErro(resp.error)}`, 'erro'); atualizarIndicador(); return false; }
  tirarDoEstado(ent, id);
  pendentes.delete(`${ent}:${id}`);
  atualizarIndicador('Salvo');
  return true;
}
async function gravarConfig(campo, valor) {
  const par = MAPA_CONFIG.find(([c]) => c === campo);
  const antigo = S.config[campo];
  S.config[campo] = valor;
  indicador.salvando++; atualizarIndicador();
  let resp;
  try { resp = await sb.from(par[3]).update({ [par[1]]: paraBanco(valor, par[2]) }).eq('id', 1).select().single(); } catch (e) { resp = { error: e }; }
  indicador.salvando--;
  if (resp.error) {
    toast(`Meta não salva: ${msgErro(resp.error)}`, 'erro');
    pendentes.set(`config:${campo}`, { ent: 'config', id: campo, antigo });
    atualizarIndicador();
    return false;
  }
  pendentes.delete(`config:${campo}`);
  S.config = Object.assign({}, S.config, configDe(resp.data, par[3]));
  atualizarIndicador('Salvo');
  return true;
}
async function reenviarPendentes() {
  for (const { ent, id } of [...pendentes.values()]) {
    if (ent === 'config') { await gravarConfig(id, S.config[id]); continue; }
    const p = pendentes.get(`${ent}:${id}`);
    const atual = S[ent].find((x) => x.id === id);
    if (!atual) { pendentes.delete(`${ent}:${id}`); continue; }
    const r = await gravar(ent, atual, p.antigo, { manterNaTela: true });
    if (r.ok && ent === 'demandas') await recarregarClientes([p.antigo && p.antigo.clienteId, r.obj.clienteId]);
  }
  atualizarIndicador();
  render();
}

/* ---------- Carga e atualização ao vivo ---------- */
async function lerTabela(t, ordem = 'id') {
  const linhas = [];
  for (let ini = 0; ; ini += 1000) {
    const { data, error } = await sb.from(t).select('*').order(ordem).range(ini, ini + 999);
    if (error) throw error;
    linhas.push(...data);
    if (data.length < 1000) return linhas;
  }
}
async function carregarTudo() {
  const dono = ehDono();
  /* O editor não pede nenhuma tabela de dinheiro (e a RLS devolveria vazio de qualquer jeito). */
  const tabelas = ENTIDADES.filter((t) => dono || !SO_DONO_TABELAS.has(t));
  const separados = dono ? Object.entries(VALOR_SEPARADO) : [];
  const linhaUnica = (t) => sb.from(t).select('*').eq('id', 1).maybeSingle().then(({ data, error }) => { if (error) throw error; return data; });
  const [cfg, fin, ...listas] = await Promise.all([
    linhaUnica('config'),
    dono ? linhaUnica('config_financeiro') : null,
    ...tabelas.map((t) => lerTabela(t)),
    ...separados.map(([, v]) => lerTabela(v.tabela, v.chave)),
  ]);
  const novo = estadoVazio();
  novo.config = Object.assign(novo.config, configDe(cfg, 'config'), dono ? configDe(fin, 'config_financeiro') : {});
  tabelas.forEach((t, i) => { novo[t] = listas[i].map((l) => objDe(t, l)); });
  separados.forEach(([ent, v], k) => {
    const valores = new Map(listas[tabelas.length + k].map((r) => [r[v.chave], doBanco(r.valor, v.tipo)]));
    novo[ent].forEach((o) => { o.valor = valores.has(o.id) ? valores.get(o.id) : valorVazio(v); });
  });
  /* Alterações não salvas continuam na tela. */
  for (const { ent, id } of pendentes.values()) {
    if (ent === 'config') { novo.config[id] = S.config[id]; continue; }
    const local = S[ent].find((x) => x.id === id);
    if (local) { novo[ent] = novo[ent].filter((x) => x.id !== id); novo[ent].push(local); }
  }
  S = novo;
}
async function recarregarClientes(ids) {
  const lista = [...new Set(ids.filter(Boolean))];
  if (!lista.length) return;
  const { data, error } = await sb.from('clientes').select('*').in('id', lista);
  if (error) { toast(`Saldo não atualizado na tela: ${msgErro(error)}. Clique em Atualizar.`, 'atencao'); return; }
  data.forEach((l) => { if (!pendentes.has(`clientes:${l.id}`)) trocarNoEstado('clientes', objDe('clientes', l)); });
}

let renderAgendado = null;
function agendarRender() {
  clearTimeout(renderAgendado);
  renderAgendado = setTimeout(() => {
    const ativo = document.activeElement;
    /* Não redesenha enquanto a pessoa digita num campo da tela ou arrasta um cartão. */
    if ((ativo && $('#conteudo').contains(ativo) && ativo.matches('input, select, textarea')) || arrastando || PAN.ativo) {
      renderAgendado = setTimeout(agendarRender, 600);
      return;
    }
    render();
  }, 120);
}
function aoMudarAoVivo(tabela, p) {
  if (tabela === 'config' || tabela === 'config_financeiro') {
    if (p.new && p.new.id === 1) {
      const cfg = configDe(p.new, tabela);
      for (const k of Object.keys(cfg)) if (!pendentes.has(`config:${k}`)) S.config[k] = cfg[k];
    }
  } else if (TABELA_DE_VALOR[tabela]) {
    const ent = TABELA_DE_VALOR[tabela], sep = VALOR_SEPARADO[ent];
    const id = (p.new && p.new[sep.chave]) || (p.old && p.old[sep.chave]);
    const o = id && S[ent].find((x) => x.id === id);
    if (o && !pendentes.has(`${ent}:${id}`)) o.valor = p.eventType === 'DELETE' ? valorVazio(sep) : doBanco(p.new.valor, sep.tipo);
  } else if (p.eventType === 'DELETE') {
    const id = p.old && p.old.id;
    if (id && !pendentes.has(`${tabela}:${id}`)) tirarDoEstado(tabela, id);
  } else if (p.new && p.new.id && !pendentes.has(`${tabela}:${p.new.id}`)) {
    trocarNoEstado(tabela, objDe(tabela, p.new));
  }
  agendarRender();
}
function estadoAoVivo(ok, texto) {
  const el = $('#ao-vivo');
  if (!el) return;
  el.className = `ao-vivo ${ok ? 'ok' : 'off'}`;
  el.innerHTML = `<span class="ponto ${ok ? 'ok' : 'atencao'}"></span>${esc(texto)}`;
  $('#btn-atualizar').classList.toggle('btn-pri', !ok);
  $('#btn-atualizar').classList.toggle('btn-sec', ok);
}
function ligarAoVivo() {
  desligarAoVivo();
  estadoAoVivo(false, 'Conectando…');
  let ch = sb.channel('hub-dados');
  /* O editor só assina tabelas sem dinheiro; a RLS também barra os eventos das outras. */
  const tabelas = ehDono()
    ? ['config', 'config_financeiro', ...ENTIDADES, ...Object.keys(TABELA_DE_VALOR)]
    : ['config', ...ENTIDADES.filter((t) => !SO_DONO_TABELAS.has(t))];
  for (const t of tabelas) {
    ch = ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, (p) => aoMudarAoVivo(t, p));
  }
  let avisou = false;
  canal = ch.subscribe((status) => {
    if (status === 'SUBSCRIBED') { estadoAoVivo(true, 'Ao vivo'); avisou = false; return; }
    if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
      estadoAoVivo(false, 'Sem tempo real');
      if (!avisou && status !== 'CLOSED') { avisou = true; toast('Atualização ao vivo indisponível. Use o botão Atualizar para ver mudanças de outras pessoas.', 'atencao'); }
    }
  });
}
function desligarAoVivo() { if (canal && sb) { sb.removeChannel(canal); } canal = null; }
async function atualizarAgora() {
  if (pendentes.size && !(await confirmar(`Há ${pendentes.size} alteração(ões) não salva(s). Atualizar mantém essas alterações na tela e traz o resto do servidor. Continuar?`, 'Atualizar'))) return;
  const b = $('#btn-atualizar');
  b.disabled = true;
  try {
    await carregarTudo();
    render();
    toast('Dados atualizados.');
  } catch (e) {
    toast(`Não atualizou: ${msgErro(e)}`, 'erro');
  } finally { b.disabled = false; }
}

/* ---------- Formulário genérico ---------- */
function campoHTML(c, valor) {
  if (c.secao) return `<div class="form-secao">${esc(c.secao)}</div>`;
  const id = `f-${c.nome}`;
  const req = c.obrigatorio ? ' required' : '';
  const v = valor ?? c.padrao ?? '';
  let input;
  if (c.tipo === 'select') {
    input = `<select id="${id}" name="${c.nome}"${req}>${c.opcoes.map(([k, r]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>`;
  } else if (c.tipo === 'textarea') {
    input = `<textarea id="${id}" name="${c.nome}" rows="${c.linhas || 3}"${req}>${esc(v)}</textarea>`;
  } else {
    const extra = c.tipo === 'number' ? ` step="${c.passo || 'any'}" min="${c.min ?? 0}" inputmode="decimal"` : '';
    input = `<input id="${id}" name="${c.nome}" type="${c.tipo || 'text'}" value="${esc(v)}"${extra}${req}${c.placeholder ? ` placeholder="${esc(c.placeholder)}"` : ''} autocomplete="off">`;
  }
  return `<div class="form-campo${c.inteiro ? ' inteiro' : ''}"><label for="${id}">${esc(c.rotulo)}${c.obrigatorio ? ' <span class="obrig" aria-hidden="true">*</span>' : ''}</label>${input}</div>`;
}
function planos(campos) { return campos.flatMap((c) => (c.detalhes ? c.campos : [c])).filter((c) => !c.secao); }

/* aoSalvar pode ser assíncrono. Se devolver false, o diálogo fica aberto com o que foi digitado. */
function abrirForm({ titulo, campos, valores = {}, aoSalvar, aoExcluir, rotuloSalvar = 'Salvar', leitura = false }) {
  const dlg = $('#dlg-form');
  const corpo = campos.map((c) => (c.detalhes
    ? `<details class="mais"${c.aberto ? ' open' : ''}><summary>${esc(c.detalhes)}</summary><div class="form-grade">${c.campos.map((x) => campoHTML(x, valores[x.nome])).join('')}</div></details>`
    : campoHTML(c, valores[c.nome]))).join('');
  dlg.innerHTML = `<form novalidate>
    <h2 id="dlg-form-titulo" class="dialogo-titulo">${esc(titulo)}</h2>
    <fieldset class="form-campos"${leitura ? ' disabled' : ''}><div class="form-grade">${corpo}</div></fieldset>
    <div class="dialogo-rodape">
      ${aoExcluir && !leitura ? '<button type="button" class="btn btn-perigo esq" data-f="excluir">Excluir</button>' : ''}
      <button type="button" class="btn btn-sec" data-f="cancelar">${leitura ? 'Fechar' : 'Cancelar'}</button>
      ${leitura ? '' : `<button type="submit" class="btn btn-pri" data-f="salvar">${esc(rotuloSalvar)}</button>`}
    </div></form>`;
  const form = $('form', dlg);
  let ocupado = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (leitura || ocupado) return;
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const vals = {};
    for (const c of planos(campos)) {
      const raw = (fd.get(c.nome) ?? '').toString().trim();
      vals[c.nome] = c.tipo === 'number' ? (raw === '' ? null : num(raw.replace(',', '.'))) : raw;
    }
    const btn = $('[data-f="salvar"]', dlg);
    ocupado = true; btn.disabled = true; btn.textContent = 'Salvando…';
    let r;
    try { r = await aoSalvar(vals); } catch (err) { console.error(err); toast(`Não salvou: ${msgErro(err)}`, 'erro'); r = false; }
    ocupado = false; btn.disabled = false; btn.textContent = rotuloSalvar;
    if (r === false) return;
    dlg.close();
    render();
  });
  $('[data-f="cancelar"]', dlg).addEventListener('click', () => dlg.close());
  if (aoExcluir && !leitura) {
    $('[data-f="excluir"]', dlg).addEventListener('click', async () => {
      dlg.close();
      if (await aoExcluir()) render();
    });
  }
  dlg.showModal();
  const primeiro = $(leitura ? '[data-f="cancelar"]' : 'input, select, textarea', dlg);
  if (primeiro) primeiro.focus();
}

/* ---------- Ações de domínio ---------- */
/* A regra do saldo roda no banco (trigger em demandas). Aqui só avisamos o que o banco fez. */
function avisosDemanda(antes, depois) {
  if (!depois) return;
  const c = cliente(depois.clienteId);
  if (antes && antes.clienteId !== depois.clienteId && antes.baixouSaldo) {
    const ant = cliente(antes.clienteId);
    toast(`Saldo ajustado: 1 vídeo devolvido a ${ant ? ant.nome : 'cliente excluído'}${c && depois.baixouSaldo ? ` e descontado de ${c.nome}` : ''}.`);
  }
  const etapaAntes = antes ? antes.etapa : 'bruto';
  if (etapaAntes === depois.etapa) return;
  if (depois.etapa === 'aprovado') {
    if (depois.pacoteFechado) { if (c) toast(`"${depois.titulo}" já foi contado no pacote anterior de ${c.nome}; o saldo atual não muda.`); }
    else if (depois.baixouSaldo && !(antes && antes.baixouSaldo) && c) {
      const s = saldo(c);
      if (s.u > s.t) toast(`${c.nome} passou do pacote: ${s.u} de ${s.t} vídeos usados.`, 'atencao');
      else toast(`Saldo de ${c.nome}: ${s.r} ${s.r === 1 ? 'vídeo restante' : 'vídeos restantes'}.`, s.r <= 2 ? 'atencao' : '');
    }
  }
  if (etapaAntes === 'aprovado' && depois.etapa !== 'aprovado') {
    if (antes && antes.baixouSaldo && !depois.baixouSaldo && antes.clienteId === depois.clienteId && c) toast(`1 vídeo devolvido ao saldo de ${c.nome}.`);
    else if (depois.pacoteFechado && c) toast(`"${depois.titulo}" era do pacote anterior de ${c.nome}; nada foi devolvido ao saldo atual.`);
  }
  if (depois.etapa === 'revisao' && rodadaEstourada(depois)) {
    toast(`"${depois.titulo}" entrou na rodada ${depois.rodada}, acima do limite de ${num(depois.limite)}.`, 'atencao');
  }
}
/* Grava a demanda e traz o saldo que o banco recalculou. */
async function gravarDemanda(obj, antigo, opcoes) {
  const antes = antigo ? Object.assign({}, antigo) : null;
  const r = await gravar('demandas', obj, antigo, opcoes);
  if (!r.ok) return null;
  await recarregarClientes([antes && antes.clienteId, r.obj.clienteId]);
  avisosDemanda(antes, r.obj);
  return r.obj;
}
/* Arrastar ou trocar etapa na lista: muda na tela na hora e grava. Se falhar, fica na tela como pendente. */
async function moverDemanda(d, nova) {
  if (!d || d.etapa === nova) return;
  const p = pendentes.get(`demandas:${d.id}`);
  const antigo = p ? p.antigo : Object.assign({}, d);
  const local = Object.assign({}, d, { etapa: nova });
  trocarNoEstado('demandas', local);
  render();
  await gravarDemanda(local, antigo, { manterNaTela: true });
  render();
}

function formDemanda(d, clientePadrao = '') {
  if (!S.clientes.length) {
    if (ehDono()) {
      toast('Cadastre um cliente antes de criar a demanda.', 'atencao');
      irPara('clientes');
      formCliente();
    } else toast('Ainda não há clientes cadastrados. Peça ao dono para cadastrar.', 'atencao');
    return;
  }
  const nova = !d;
  const base = d || { clienteId: clientePadrao || UI.demFiltro || '', etapa: 'bruto', prioridade: 'media', rodada: 0 };
  const detalhes = [
    { nome: 'etapa', rotulo: 'Etapa', tipo: 'select', opcoes: ETAPAS },
    { nome: 'prioridade', rotulo: 'Prioridade', tipo: 'select', opcoes: PRIORIDADES },
    ...(ehDono() ? [{ nome: 'valor', rotulo: 'Valor (R$)', tipo: 'number' }] : []),
    { nome: 'horas', rotulo: 'Tempo gasto (horas)', tipo: 'number', passo: '0.25' },
    { nome: 'rodada', rotulo: 'Rodada de revisão atual', tipo: 'number', passo: '1' },
    { nome: 'limite', rotulo: 'Limite de rodadas', tipo: 'number', passo: '1', placeholder: 'Do pacote do cliente' },
    { nome: 'obs', rotulo: 'Observações', tipo: 'textarea', inteiro: true },
  ];
  abrirForm({
    titulo: nova ? 'Nova demanda' : 'Editar demanda',
    valores: base,
    campos: [
      { nome: 'titulo', rotulo: 'Título', obrigatorio: true, inteiro: true, placeholder: 'Ex.: Reels do procedimento' },
      { nome: 'clienteId', rotulo: 'Cliente', tipo: 'select', obrigatorio: true, opcoes: opcoesClientes(base.clienteId) },
      { nome: 'prazo', rotulo: 'Prazo', tipo: 'date', obrigatorio: true },
      { detalhes: 'Mais detalhes (opcional)', aberto: !nova, campos: detalhes },
    ],
    async aoSalvar(v) {
      if (v.limite === null) { const p = pacote(cliente(v.clienteId)?.pacoteId); v.limite = p ? num(p.rodadas) : 2; }
      v.rodada = v.rodada ?? 0;
      v.etapa = v.etapa || 'bruto';
      if (nova) {
        const obj = Object.assign({ id: uid('dm'), criado: hojeISO() }, v);
        if (!(await gravarDemanda(obj, null))) return false;
        toast('Demanda criada.');
      } else {
        const atual = S.demandas.find((x) => x.id === d.id) || d;
        const p = pendentes.get(`demandas:${d.id}`);
        const obj = Object.assign({}, atual, v);
        if (!(await gravarDemanda(obj, p ? p.antigo : atual))) return false;
      }
      return true;
    },
    aoExcluir: nova ? null : async () => {
      const contada = d.baixouSaldo && !d.pacoteFechado;
      if (!(await confirmar(`Excluir a demanda "${d.titulo}"?${contada ? ' Ela já foi contada no pacote: 1 vídeo volta para o saldo do cliente.' : ''}`))) return false;
      if (!(await apagar('demandas', d.id))) return false;
      if (contada) await recarregarClientes([d.clienteId]); // o banco devolveu o vídeo (trigger ao apagar)
      return true;
    },
  });
}

function formCliente(c) {
  if (!ehDono()) { toast('Só o dono altera clientes.', 'atencao'); return; }
  const nova = !c;
  const base = c ? Object.assign({}, c, Object.fromEntries(Object.entries(c.estilo || {}).map(([k, v]) => [`estilo_${k}`, v])))
    : { status: 'ativo', inicio: hojeISO(), videosUsados: 0 };
  abrirForm({
    titulo: nova ? 'Novo cliente' : `Editar ${c.nome}`,
    valores: base,
    campos: [
      { secao: 'Contato' },
      { nome: 'nome', rotulo: 'Nome', obrigatorio: true, inteiro: true },
      { nome: 'instagram', rotulo: '@instagram', placeholder: '@perfil' },
      { nome: 'whatsapp', rotulo: 'WhatsApp', tipo: 'tel', placeholder: '(00) 00000-0000' },
      { nome: 'email', rotulo: 'E-mail', tipo: 'email' },
      { nome: 'nicho', rotulo: 'Nicho' },
      { nome: 'inicio', rotulo: 'Data de início', tipo: 'date' },
      { nome: 'status', rotulo: 'Status', tipo: 'select', opcoes: STATUS_CLIENTE },
      { secao: 'Pacote' },
      { nome: 'pacoteId', rotulo: 'Pacote atual', tipo: 'select', opcoes: [['', 'Nenhum']].concat(S.pacotes.map((p) => [p.id, p.nome])) },
      { nome: 'pacoteInicio', rotulo: 'Início do pacote', tipo: 'date' },
      { nome: 'videosUsados', rotulo: 'Vídeos usados', tipo: 'number', passo: '1' },
      { nome: 'videosTotal', rotulo: 'Vídeos no pacote', tipo: 'number', passo: '1', placeholder: 'Do pacote' },
      { secao: 'Ficha de estilo' },
      { nome: 'estilo_fonte', rotulo: 'Fonte' },
      { nome: 'estilo_lut', rotulo: 'LUT' },
      { nome: 'estilo_legenda', rotulo: 'Modelo de legenda' },
      { nome: 'estilo_trilha', rotulo: 'Trilha' },
      { nome: 'estilo_referencias', rotulo: 'Referências', tipo: 'textarea', inteiro: true },
      { nome: 'estilo_skills', rotulo: 'Skills de edição', tipo: 'textarea', inteiro: true, placeholder: 'Técnicas, plugins e receitas que este cliente usa' },
      { secao: 'Pastas e observações' },
      { nome: 'pastaBruto', rotulo: 'Link da pasta do bruto', inteiro: true, placeholder: 'https://… ou file:///…' },
      { nome: 'pastaEntrega', rotulo: 'Link da pasta de entrega', inteiro: true, placeholder: 'https://… ou file:///…' },
      { nome: 'obs', rotulo: 'Observações', tipo: 'textarea', inteiro: true },
    ],
    async aoSalvar(v) {
      const estilo = Object.assign({}, c ? c.estilo : {});
      for (const k of Object.keys(v)) if (k.startsWith('estilo_')) { estilo[k.slice(7)] = v[k]; delete v[k]; }
      v.estilo = estilo;
      const p = pacote(v.pacoteId);
      if (v.videosTotal === null) v.videosTotal = p ? num(p.videos) : 0;
      if (v.videosUsados === null) v.videosUsados = 0;
      if (p && !v.pacoteInicio) v.pacoteInicio = hojeISO();
      const atual = c ? (cliente(c.id) || c) : null;
      const obj = Object.assign({ id: c ? c.id : uid('cl') }, atual || {}, v);
      const r = await gravar('clientes', obj, atual);
      if (!r.ok) return false;
      if (nova) { UI.clienteSel = obj.id; toast('Cliente cadastrado.'); }
      /* Mantém a ficha salva visível mesmo se o status saiu do filtro atual. */
      if (UI.clienteStatus !== 'todos' && v.status && v.status !== UI.clienteStatus) { UI.clienteStatus = 'todos'; salvarPreferencias(); }
      return true;
    },
    aoExcluir: nova ? null : async () => {
      const n = S.demandas.filter((d) => d.clienteId === c.id).length + S.lancamentos.filter((l) => l.clienteId === c.id).length;
      const extra = n ? ` As ${n} demandas e lançamentos dele continuam salvos, como "Sem cliente".` : '';
      if (!(await confirmar(`Excluir o cliente ${c.nome}?${extra}`))) return false;
      if (!(await apagar('clientes', c.id))) return false;
      /* O banco deixa as demandas e lançamentos sem cliente (on delete set null). */
      S.demandas.forEach((d) => { if (d.clienteId === c.id) d.clienteId = ''; });
      S.lancamentos.forEach((l) => { if (l.clienteId === c.id) l.clienteId = ''; });
      UI.clienteSel = null;
      return true;
    },
  });
}

async function renovarPacote(c) {
  if (!ehDono() || !c) return;
  const p = pacote(c.pacoteId);
  if (!p) { toast('Escolha um pacote na ficha do cliente antes de renovar.', 'atencao'); return; }
  if (!(await confirmar(`Renovar ${p.nome} para ${c.nome}? O saldo volta para 0 de ${num(p.videos)} e entra um lançamento pendente de ${fmtBRL(p.valor)}.`, 'Renovar'))) return;
  /* Tudo numa transação no banco: zera saldo, prende os aprovados ao pacote anterior e cria o lançamento. */
  const { error } = await sb.rpc('renovar_pacote', { p_cliente: c.id });
  if (error) { toast(`Não renovou: ${msgErro(error)}`, 'erro'); return; }
  try { await carregarTudo(); } catch (e) { toast(`Renovado, mas a tela não atualizou: ${msgErro(e)}. Clique em Atualizar.`, 'atencao'); }
  toast('Pacote renovado e lançamento criado.');
  render();
}

function formLancamento(l, padrao = {}) {
  if (!ehDono()) return;
  const nova = !l;
  abrirForm({
    titulo: nova ? 'Novo lançamento' : 'Editar lançamento',
    valores: l || Object.assign({ status: 'pendente', vencimento: hojeISO() }, padrao),
    campos: [
      { nome: 'descricao', rotulo: 'Descrição', obrigatorio: true, inteiro: true },
      { nome: 'clienteId', rotulo: 'Cliente', tipo: 'select', opcoes: opcoesClientes(l?.clienteId, true, 'Sem cliente') },
      { nome: 'valor', rotulo: 'Valor (R$)', tipo: 'number', obrigatorio: true },
      { nome: 'vencimento', rotulo: 'Vencimento', tipo: 'date', obrigatorio: true },
      { nome: 'status', rotulo: 'Status', tipo: 'select', opcoes: STATUS_LANC },
      { nome: 'pagoEm', rotulo: 'Data do pagamento', tipo: 'date' },
    ],
    async aoSalvar(v) {
      if (v.status === 'pago' && !v.pagoEm) v.pagoEm = hojeISO();
      if (v.status !== 'pago') v.pagoEm = null;
      const obj = Object.assign({ id: l ? l.id : uid('lc') }, l || {}, v);
      return (await gravar('lancamentos', obj, l || null)).ok;
    },
    aoExcluir: nova ? null : async () => {
      if (!(await confirmar(`Excluir o lançamento "${l.descricao}" de ${fmtBRL(l.valor)}?`))) return false;
      return apagar('lancamentos', l.id);
    },
  });
}

function formEvento(ev, data) {
  const nova = !ev;
  if (nova && !ehDono()) return;
  abrirForm({
    titulo: nova ? 'Novo evento' : (ehDono() ? 'Editar evento' : 'Evento'),
    leitura: !ehDono(),
    valores: ev || { data: data || hojeISO(), tipo: 'gravacao' },
    campos: [
      { nome: 'titulo', rotulo: 'Título', obrigatorio: true, inteiro: true },
      { nome: 'tipo', rotulo: 'Tipo', tipo: 'select', opcoes: TIPOS_EVENTO },
      { nome: 'data', rotulo: 'Data', tipo: 'date', obrigatorio: true },
      { nome: 'hora', rotulo: 'Hora', tipo: 'time' },
      { nome: 'obs', rotulo: 'Observações', tipo: 'textarea', inteiro: true },
    ],
    async aoSalvar(v) {
      const obj = Object.assign({ id: ev ? ev.id : uid('ev') }, ev || {}, v);
      return (await gravar('eventos', obj, ev || null)).ok;
    },
    aoExcluir: nova ? null : async () => {
      if (!(await confirmar(`Excluir o evento "${ev.titulo}"?`))) return false;
      return apagar('eventos', ev.id);
    },
  });
}

function formProposta(p) {
  if (!ehDono()) return;
  const nova = !p;
  abrirForm({
    titulo: nova ? 'Nova proposta' : 'Editar proposta',
    valores: p || { etapa: 'enviada', data: hojeISO() },
    campos: [
      { nome: 'nome', rotulo: 'Cliente em potencial', obrigatorio: true, inteiro: true },
      { nome: 'contato', rotulo: 'Contato' },
      { nome: 'valor', rotulo: 'Valor estimado (R$)', tipo: 'number' },
      { nome: 'etapa', rotulo: 'Etapa', tipo: 'select', opcoes: FUNIL },
      { nome: 'data', rotulo: 'Data da proposta', tipo: 'date' },
      { nome: 'obs', rotulo: 'Observações', tipo: 'textarea', inteiro: true },
    ],
    async aoSalvar(v) {
      const obj = Object.assign({ id: p ? p.id : uid('pr') }, p || {}, v);
      return (await gravar('propostas', obj, p || null)).ok;
    },
    aoExcluir: nova ? null : async () => {
      if (!(await confirmar(`Excluir a proposta de ${p.nome}?`))) return false;
      return apagar('propostas', p.id);
    },
  });
}

/* ---------- Componentes de visão ---------- */
function cabecalho(titulo, sub, acoes = '') {
  return `<div class="cabecalho"><div><h1>${esc(titulo)}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="barra-ferramentas">${acoes}</div></div>`;
}
function card(rot, valor, sub = '', extra = '', cls = '') {
  return `<section class="card"><div class="card-rotulo">${rot}</div><div class="card-valor ${cls}">${valor}</div>${sub ? `<div class="card-sub">${sub}</div>` : ''}${extra}</section>`;
}
function barra(pct, cls = '') { return `<div class="barra ${cls}" role="presentation"><span style="width:${Math.max(0, Math.min(100, pct)).toFixed(1)}%"></span></div>`; }

/* Itens de agenda (demandas, financeiro, eventos) por data */
function itensAgenda(de, ate) {
  const dentro = (s) => ehISO(s) && s >= de && s <= ate;
  const itens = [];
  S.demandas.filter((d) => dentro(d.prazo)).forEach((d) => itens.push({
    data: d.prazo, tipo: 'demanda', id: d.id, titulo: d.titulo, clienteId: d.clienteId, detalhe: rotulo(ETAPAS, d.etapa),
    feito: d.etapa === 'aprovado', estado: demandaAtrasada(d) ? 'atrasado' : 'ok',
  }));
  if (ehDono()) {
    S.lancamentos.filter((l) => dentro(l.vencimento)).forEach((l) => itens.push({
      data: l.vencimento, tipo: 'lancamento', id: l.id, titulo: `${l.descricao} · ${fmtBRL(l.valor)}`, clienteId: l.clienteId || '', detalhe: 'vencimento',
      feito: l.status === 'pago', estado: statusLanc(l) === 'atrasado' ? 'atrasado' : 'financeiro',
    }));
  }
  S.eventos.filter((e) => dentro(e.data)).forEach((e) => itens.push({
    data: e.data, tipo: 'evento', id: e.id, titulo: `${e.hora ? `${e.hora} ` : ''}${e.titulo}`, detalhe: rotulo(TIPOS_EVENTO, e.tipo),
    feito: false, estado: 'evento',
  }));
  return itens.sort((a, b) => (a.data + a.titulo).localeCompare(b.data + b.titulo));
}
function linhaAgenda(it, mostrarData = true) {
  const tipo = { demanda: 'Demanda', lancamento: 'Financeiro', evento: rotulo(TIPOS_EVENTO, 'outro') }[it.tipo];
  const tag = it.estado === 'atrasado' ? '<span class="tag atrasado">Atrasado</span>'
    : `<span class="tag">${it.tipo === 'evento' ? esc(it.detalhe) : tipo}</span>`;
  return `<li><button type="button" class="linha-item" data-acao="abrir-item" data-tipo="${it.tipo}" data-id="${esc(it.id)}">
    <span class="mono texto-sec">${mostrarData ? fmtData(it.data) : ''}</span>
    <span style="min-width:0"><span class="titulo" style="display:block">${esc(it.titulo)}</span><span class="detalhe">${it.tipo === 'evento' ? '' : `${nomeClienteHTML(it.clienteId)} · `}${esc(it.detalhe)}</span></span>
    ${tag}</button></li>`;
}

/* ---------- Visão: Painel ---------- */
function vPainel() {
  const h = hojeISO(), fim7 = addDias(h, 7), mes = mesDe(h);
  const dono = ehDono();
  /* Em produção = Bruto recebido + Em edição + Revisão do cliente (tudo que não está Aprovado). */
  const producao = S.demandas.filter((d) => d.etapa !== 'aprovado');
  const aprovadosMes = S.demandas.filter((d) => d.etapa === 'aprovado' && mesDe(d.aprovadoEm) === mes).length;
  const atrasadas = producao.filter(demandaAtrasada);
  const prox7 = producao.filter((d) => ehISO(d.prazo) && d.prazo >= h && d.prazo <= fim7);
  const fat = receitaPaga((l) => mesPagamento(l) === mes && !deCortesia(l.clienteId));
  const meta = num(S.config.metaMensal);
  const pct = meta > 0 ? (fat / meta) * 100 : 0;
  const aberto = S.lancamentos.filter((l) => l.status !== 'pago');
  const receber = soma(aberto, (l) => l.valor);
  const atrasadoFin = soma(aberto.filter((l) => statusLanc(l) === 'atrasado'), (l) => l.valor);
  const ativos = S.clientes.filter((c) => c.status === 'ativo');
  const acabando = ativos.filter((c) => saldo(c).t > 0 && saldo(c).r <= 2);
  const restantes = soma(ativos.filter((c) => saldo(c).t > 0), (c) => saldo(c).r);
  const sem = inicioSemana(h), fimSem = addDias(sem, 6);
  const naSemana = S.demandas.filter((d) => ehISO(d.prazo) && d.prazo >= sem && d.prazo <= fimSem).length;
  const capMeta = num(S.config.metaSemanal);

  const alerta = capMeta > 0 && naSemana > capMeta
    ? `<div class="alerta"><span class="ponto atencao"></span>${naSemana} vídeos com prazo nesta semana, acima da meta de ${capMeta}. <a href="#capacidade">Ver capacidade</a></div>` : '';

  const listaAcabando = acabando.length
    ? `<ul class="card-lista">${acabando.map((c) => `<li><a href="#clientes" class="nome-cliente" data-acao="ver-cliente" data-id="${esc(c.id)}">${esc(c.nome)}</a><span class="mono ${saldo(c).r === 0 ? 'cor-atrasado' : 'cor-atencao'}">${saldo(c).r} rest.</span></li>`).join('')}</ul>`
    : '';

  const hojeItens = itensAgenda(h, h);
  const atrasadosItens = itensAgenda('0000-01-01', addDias(h, -1)).filter((i) => i.estado === 'atrasado');
  const semanaItens = fimSem > h ? itensAgenda(addDias(h, 1), fimSem).filter((i) => !i.feito) : [];

  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const resumo = [plural(ativos.length, 'cliente ativo', 'clientes ativos'),
    `${plural(restantes, 'vídeo restante', 'vídeos restantes')} nos pacotes`,
    `${plural(acabando.length, 'pacote', 'pacotes')} perto do fim`].join(' · ');
  const cardsFinanceiro = dono ? `
    ${card('Faturamento do mês', fmtBRL(fat), `${meta > 0 ? `${decimal.format(pct)}% da meta` : 'Defina uma meta'} · sem cortesias`,
    `${barra(pct)}<label class="meta-linha">Meta <input type="number" min="0" step="100" data-config="metaMensal" value="${esc(meta)}" aria-label="Meta de faturamento mensal"></label>`)}
    ${card('A receber', fmtBRL(receber), atrasadoFin > 0 ? `<span class="cor-atrasado">${fmtBRL(atrasadoFin)} em atraso</span>` : `${aberto.length} lançamentos em aberto`)}` : '';
  return `<div class="cabecalho cabecalho-painel"><div>
      <p class="painel-data">${esc(new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date()))}</p>
      <h1 class="saudacao">${saudacao()}, ${esc(primeiroNome())}</h1>
      <p class="painel-resumo">${resumo}</p>
    </div><div class="barra-ferramentas"><button type="button" class="btn btn-pri" data-acao="nova-demanda">Nova demanda <kbd>N</kbd></button></div></div>
  ${alerta}
  <div class="grade-cards">
    ${card('Vídeos em produção', producao.length, `Bruto, edição e revisão · ${aprovadosMes === 1 ? '1 aprovado no mês' : `${aprovadosMes} aprovados no mês`}`)}
    ${card('Atrasados', atrasadas.length, atrasadas.length ? 'Prazo vencido e não aprovado' : 'Nenhum prazo vencido', '', atrasadas.length ? 'cor-atrasado' : '')}
    ${card('Prazos nos próximos 7 dias', prox7.length, `Até ${fmtData(fim7)}`)}
    ${cardsFinanceiro}
    ${card('Pacote acabando', acabando.length, acabando.length ? 'Clientes ativos com 2 vídeos ou menos' : 'Nenhum cliente com saldo baixo', listaAcabando, acabando.length ? 'cor-atencao' : '')}
  </div>
  <div class="duas-colunas secao">
    <section><h2 style="margin-bottom:12px">Hoje</h2>
      <ul class="lista">${atrasadosItens.concat(hojeItens).map((i) => linhaAgenda(i)).join('') || '<li class="vazio">Nada para hoje.</li>'}</ul>
    </section>
    <section><h2 style="margin-bottom:12px">Esta semana</h2>
      <ul class="lista">${semanaItens.map((i) => linhaAgenda(i)).join('') || '<li class="vazio">Nada mais até domingo.</li>'}</ul>
    </section>
  </div>`;
}

/* ---------- Visão: Clientes ---------- */
function linkPasta(u) {
  if (!u) return '—';
  const seguro = /^(https?:|file:)/i.test(u);
  return seguro ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a>` : esc(u);
}
function vClientes() {
  const busca = UI.clienteBusca.toLowerCase();
  const lista = [...S.clientes]
    .filter((c) => UI.clienteStatus === 'todos' || c.status === UI.clienteStatus)
    .filter((c) => !busca || `${c.nome} ${c.instagram} ${c.nicho}`.toLowerCase().includes(busca))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  if (!lista.some((c) => c.id === UI.clienteSel)) UI.clienteSel = lista.length ? lista[0].id : null;
  const sel = cliente(UI.clienteSel);
  const itens = lista.map((c) => {
    const s = saldo(c);
    return `<li><button type="button" class="cliente-item" data-acao="ver-cliente" data-id="${esc(c.id)}" aria-current="${c.id === UI.clienteSel}">
      <span class="linha"><span class="nome nome-cliente">${esc(c.nome)}</span>${tagStatusCliente(c.status)}</span>
      <span class="linha texto-sec" style="font-size:12px;margin-top:2px"><span>${esc(c.instagram || c.nicho || '')}</span><span class="mono">${s.t ? `${s.u}/${s.t}` : ''}</span></span>
    </button></li>`;
  }).join('');
  const nAtivos = S.clientes.filter((c) => c.status === 'ativo').length;
  return `${cabecalho('Clientes', nAtivos === 1 ? '1 cliente ativo' : `${nAtivos} clientes ativos`,
    ehDono() ? '<button type="button" class="btn btn-pri" data-acao="novo-cliente">Novo cliente</button>' : '<span class="tag">Somente leitura</span>')}
  <div class="clientes-layout">
    <div>
      <div class="barra-ferramentas" style="margin-bottom:10px">
        <input type="search" placeholder="Buscar" value="${esc(UI.clienteBusca)}" data-ui="clienteBusca" aria-label="Buscar cliente" style="flex:1">
        <select data-ui="clienteStatus" class="campo-inline" aria-label="Filtrar por status">
          ${FILTRO_CLIENTES.map(([k, r]) => `<option value="${k}"${UI.clienteStatus === k ? ' selected' : ''}>${r}</option>`).join('')}
        </select>
      </div>
      <ul class="lista">${itens || `<li class="vazio">${S.clientes.length ? 'Nenhum cliente neste filtro.' : (ehDono() ? 'Nenhum cliente. Use "Novo cliente".' : 'Nenhum cliente cadastrado.')}</li>`}</ul>
    </div>
    ${sel ? fichaCliente(sel) : '<div class="ficha vazio">Selecione um cliente.</div>'}
  </div>`;
}
function fichaCliente(c) {
  const dono = ehDono();
  const s = saldo(c);
  const p = pacote(c.pacoteId);
  const venc = vencimentoPacote(c);
  const dem = S.demandas.filter((d) => d.clienteId === c.id).sort((a, b) => (a.prazo || '').localeCompare(b.prazo || ''));
  const recebido = receitaPaga((l) => l.clienteId === c.id);
  const emAberto = soma(S.lancamentos.filter((l) => l.clienteId === c.id && l.status !== 'pago'), (l) => l.valor);
  const horas = soma(dem, (d) => d.horas);
  const vh = horas > 0 ? fmtBRL(recebido / horas) : '—';
  const e = c.estilo || {};
  const pctSaldo = s.t ? (s.u / s.t) * 100 : 0;
  const clsSaldo = s.t && s.r === 0 ? 'atrasado' : s.t && s.r <= 2 ? 'atencao' : '';
  const numeros = dono ? `<div class="ficha-bloco"><h3>Números</h3>
        <dl class="dados">
          <dt>Recebido</dt><dd class="mono">${fmtBRL(recebido)}</dd>
          <dt>Em aberto</dt><dd class="mono">${fmtBRL(emAberto)}</dd>
          <dt>Horas lançadas</dt><dd class="mono">${fmtHoras(horas)}</dd>
          <dt>Valor/hora real</dt><dd class="mono destaque">${vh}</dd>
        </dl>
      </div>` : '';
  return `<article class="ficha" aria-label="Ficha de ${esc(c.nome)}">
    <div class="ficha-cab">
      <div><h2 class="nome-cliente" style="font-size:18px">${esc(c.nome)}</h2><p class="texto-sec" style="margin-top:4px">${esc(c.nicho || 'Sem nicho')} · cliente desde ${fmtData(c.inicio)}</p></div>
      <div class="barra-ferramentas">${tagStatusCliente(c.status)}
        ${dono ? `<button type="button" class="btn btn-sec btn-mini" data-acao="renovar-pacote" data-id="${esc(c.id)}">Renovar pacote</button>
        <button type="button" class="btn btn-sec btn-mini" data-acao="editar-cliente" data-id="${esc(c.id)}">Editar</button>` : ''}
      </div>
    </div>
    <div class="ficha-grade">
      <div class="ficha-bloco"><h3>Pacote</h3>
        <dl class="dados">
          <dt>Pacote atual</dt><dd>${p ? esc(p.nome) : '—'}</dd>
          <dt>Saldo</dt><dd><span class="mono">${s.u} usados de ${s.t}</span> · <span class="${clsSaldo ? `cor-${clsSaldo}` : 'texto-sec'}">${s.r} ${s.r === 1 ? 'restante' : 'restantes'}</span>${barra(pctSaldo, clsSaldo)}</dd>
          <dt>Início do pacote</dt><dd class="mono">${fmtData(c.pacoteInicio)}</dd>
          <dt>Validade</dt><dd class="mono ${venc && venc < hojeISO() ? 'cor-atrasado' : ''}">${venc ? `até ${fmtData(venc)}` : '—'}</dd>
        </dl>
      </div>
      <div class="ficha-bloco"><h3>Contato</h3>
        <dl class="dados">
          <dt>Instagram</dt><dd>${esc(c.instagram || '—')}</dd>
          <dt>WhatsApp</dt><dd class="mono">${esc(c.whatsapp || '—')}</dd>
          <dt>E-mail</dt><dd>${esc(c.email || '—')}</dd>
        </dl>
      </div>
      <div class="ficha-bloco"><h3>Ficha de estilo</h3>
        <dl class="dados">
          <dt>Fonte</dt><dd>${esc(e.fonte || '—')}</dd>
          <dt>LUT</dt><dd>${esc(e.lut || '—')}</dd>
          <dt>Legenda</dt><dd>${esc(e.legenda || '—')}</dd>
          <dt>Trilha</dt><dd>${esc(e.trilha || '—')}</dd>
          <dt>Referências</dt><dd class="pre">${esc(e.referencias || '—')}</dd>
          <dt>Skills de edição</dt><dd class="pre">${esc(e.skills || '—')}</dd>
        </dl>
      </div>
      ${numeros}
      <div class="ficha-bloco"><h3>Pastas</h3>
        <dl class="dados"><dt>Bruto</dt><dd>${linkPasta(c.pastaBruto)}</dd><dt>Entrega</dt><dd>${linkPasta(c.pastaEntrega)}</dd></dl>
      </div>
      <div class="ficha-bloco"><h3>Observações</h3><p class="pre">${esc(c.obs || '—')}</p></div>
    </div>
    <div class="secao">
      <div class="secao-cab"><h2>Demandas</h2><button type="button" class="btn btn-sec btn-mini" data-acao="nova-demanda" data-cliente="${esc(c.id)}">Nova demanda</button></div>
      <ul class="lista">${dem.map((d) => `<li><button type="button" class="linha-item" data-acao="editar-demanda" data-id="${esc(d.id)}">
        <span class="mono ${demandaAtrasada(d) ? 'cor-atrasado' : 'texto-sec'}">${fmtData(d.prazo)}</span>
        <span class="titulo">${esc(d.titulo)}</span><span class="tag ${d.etapa === 'aprovado' ? 'ok' : ''}">${esc(rotulo(ETAPAS, d.etapa))}</span></button></li>`).join('') || '<li class="vazio">Sem demandas.</li>'}</ul>
    </div>
  </article>`;
}

/* ---------- Visão: Demandas ---------- */
function demandasFiltradas() { return S.demandas.filter((d) => !UI.demFiltro || d.clienteId === UI.demFiltro); }
function cartaoDemanda(d) {
  const atr = demandaAtrasada(d), est = rodadaEstourada(d);
  const naoSalvo = pendentes.has(`demandas:${d.id}`);
  const valor = ehDono() ? `<span class="mono">${d.valor !== null && d.valor !== undefined && d.valor !== '' ? fmtBRL(d.valor) : '—'}</span>` : '<span></span>';
  return `<article class="cartao${atr ? ' atrasada' : ''}${est ? ' estourado' : ''}${naoSalvo ? ' nao-salvo' : ''}" draggable="true" tabindex="0" role="button"
      data-drag="demanda" data-id="${esc(d.id)}" data-acao="editar-demanda" aria-label="${esc(d.titulo)}, ${esc(nomeCliente(d.clienteId))}, prazo ${fmtData(d.prazo)}${naoSalvo ? ', não salvo' : ''}">
    <div class="titulo">${esc(d.titulo)}</div>
    <div class="linha">${nomeClienteHTML(d.clienteId)}${tagPrioridade(d.prioridade)}</div>
    <div class="linha"><span class="mono ${atr ? 'cor-atrasado' : ''}">${fmtData(d.prazo)}</span>
      <span class="mono ${est ? 'cor-atencao' : ''}" title="Rodada de revisão">R ${num(d.rodada)}/${num(d.limite)}</span></div>
    <div class="linha">${valor}<span class="mono">${fmtHoras(d.horas)}</span></div>
    ${naoSalvo ? '<div class="linha"><span class="cor-atrasado" style="font-size:11px">Não salvo</span></div>' : ''}
  </article>`;
}
function vDemandas() {
  const dono = ehDono();
  const lista = demandasFiltradas();
  const filtro = `<select class="campo-inline" data-ui="demFiltro" aria-label="Filtrar por cliente">
    ${opcoesClientes(UI.demFiltro, true, 'Todos os clientes').map(([k, r]) => `<option value="${esc(k)}"${k === UI.demFiltro ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>`;
  const modos = `<button type="button" class="btn btn-fantasma" data-acao="modo-demanda" data-modo="kanban" aria-pressed="${UI.demModo === 'kanban'}">Quadro</button>
    <button type="button" class="btn btn-fantasma" data-acao="modo-demanda" data-modo="lista" aria-pressed="${UI.demModo === 'lista'}">Lista</button>`;
  const topo = cabecalho('Demandas', `${lista.filter((d) => d.etapa !== 'aprovado').length} em aberto · arraste o cartão para mudar de etapa · segure Espaço e arraste para rolar`,
    `${filtro}${modos}<button type="button" class="btn btn-pri" data-acao="nova-demanda">Nova demanda <kbd>N</kbd></button>`);
  if (UI.demModo === 'lista') {
    const ord = [...lista].sort((a, b) => (a.etapa === 'aprovado') - (b.etapa === 'aprovado') || (a.prazo || '').localeCompare(b.prazo || ''));
    const cols = dono ? 8 : 7;
    return `${topo}<div class="tabela-envolve"><table>
      <thead><tr><th>Título</th><th>Cliente</th><th>Etapa</th><th>Prazo</th><th class="num">Rodada</th>${dono ? '<th class="num">Valor</th>' : ''}<th class="num">Horas</th><th>Prioridade</th></tr></thead>
      <tbody>${ord.map((d) => `<tr class="clicavel${pendentes.has(`demandas:${d.id}`) ? ' nao-salvo' : ''}" data-acao="editar-demanda" data-id="${esc(d.id)}">
        <td>${esc(d.titulo)}</td><td>${nomeClienteHTML(d.clienteId)}</td>
        <td><select class="campo-inline" data-mover="${esc(d.id)}" aria-label="Etapa de ${esc(d.titulo)}">${ETAPAS.map(([k, r]) => `<option value="${k}"${k === d.etapa ? ' selected' : ''}>${r}</option>`).join('')}</select></td>
        <td class="mono ${demandaAtrasada(d) ? 'cor-atrasado' : ''}">${fmtData(d.prazo)}</td>
        <td class="num mono ${rodadaEstourada(d) ? 'cor-atencao' : ''}">${num(d.rodada)}/${num(d.limite)}</td>
        ${dono ? `<td class="num mono">${d.valor ? fmtBRL(d.valor) : '—'}</td>` : ''}<td class="num mono">${decimal.format(num(d.horas))}</td><td>${tagPrioridade(d.prioridade)}</td></tr>`).join('')
        || `<tr><td colspan="${cols}" class="vazio">Nenhuma demanda.</td></tr>`}</tbody></table></div>`;
  }
  const colunas = ETAPAS.map(([k, r]) => {
    const cs = lista.filter((d) => d.etapa === k).sort((a, b) => (a.prazo || '').localeCompare(b.prazo || ''));
    return `<section class="coluna" data-coluna="${k}" data-tipo="demanda" aria-label="${r}">
      <div class="coluna-cab"><span>${r}</span><span class="num">${cs.length}</span></div>
      ${cs.map(cartaoDemanda).join('')}</section>`;
  }).join('');
  return `${topo}<div class="kanban">${colunas}</div>`;
}

/* ---------- Visão: Pacotes ---------- */
function vPacotes() {
  const dono = ehDono();
  const linhas = S.pacotes.map((p) => {
    const usando = S.clientes.filter((c) => c.pacoteId === p.id).length;
    const porVideo = num(p.videos) > 0 ? fmtBRL(num(p.valor) / num(p.videos)) : '—';
    const inp = (campo, tipo = 'number', cls = 'campo-num') => (dono
      ? `<input class="campo-inline ${cls}" type="${tipo}" ${tipo === 'number' ? 'min="0" step="any"' : ''} value="${esc(p[campo])}" data-pacote="${esc(p.id)}" data-campo="${campo}" aria-label="${campo} de ${esc(p.nome)}">`
      : `<span class="${tipo === 'number' ? 'mono' : ''}">${esc(p[campo])}</span>`);
    return `<tr><td>${inp('nome', 'text', '')}</td><td class="num">${inp('videos')}</td>
      ${dono ? `<td class="num">${inp('valor')}</td><td class="num mono texto-sec">${porVideo}</td>` : ''}<td class="num">${inp('rodadas')}</td><td class="num">${inp('validade')}</td>
      <td class="num mono">${usando}</td>
      ${dono ? `<td><div class="acoes"><button type="button" class="btn btn-perigo btn-mini" data-acao="excluir-pacote" data-id="${esc(p.id)}">Excluir</button></div></td>` : ''}</tr>`;
  }).join('');
  const cab = dono
    ? '<th>Nome</th><th class="num">Vídeos</th><th class="num">Valor (R$)</th><th class="num">Por vídeo</th><th class="num">Rodadas de revisão</th><th class="num">Validade (dias)</th><th class="num">Clientes</th><th></th>'
    : '<th>Nome</th><th class="num">Vídeos</th><th class="num">Rodadas de revisão</th><th class="num">Validade (dias)</th><th class="num">Clientes</th>';
  return `${cabecalho('Pacotes', dono ? 'Edite direto na tabela. Salva sozinho.' : 'Somente leitura.', dono ? '<button type="button" class="btn btn-pri" data-acao="novo-pacote">Novo pacote</button>' : '')}
  <div class="tabela-envolve"><table>
    <thead><tr>${cab}</tr></thead>
    <tbody>${linhas || `<tr><td colspan="${dono ? 8 : 5}" class="vazio">Nenhum pacote.</td></tr>`}</tbody></table></div>
  <p class="texto-sec secao" style="margin-top:16px;font-size:12px">O limite de rodadas vira o padrão das novas demandas do cliente. A validade conta a partir do início do pacote, na ficha do cliente.</p>`;
}

/* ---------- Visão: Financeiro (só dono) ---------- */
function graficoBarras(dados) {
  const W = 600, H = 220, t = 28, b = 30, l = 8, r = 8;
  const max = Math.max(...dados.map((d) => d.valor), 1);
  const passo = (W - l - r) / dados.length, bw = Math.min(56, passo * 0.56);
  const ch = H - t - b;
  const barras = dados.map((d, i) => {
    const h = d.valor > 0 ? Math.max(2, (d.valor / max) * ch) : 0;
    const x = l + passo * i + (passo - bw) / 2, y = t + ch - h;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="#0E5E6F"><title>${esc(d.rotulo)}: ${fmtBRL(d.valor)}</title></rect>
      <text x="${(x + bw / 2).toFixed(1)}" y="${(y - 8).toFixed(1)}" text-anchor="middle"${d.atual ? ' style="fill:#3FA3B5"' : ''}>${d.valor > 0 ? esc(moedaCompacta.format(d.valor)) : 'R$ 0'}</text>
      <text x="${(x + bw / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle"${d.atual ? ' style="fill:#ECEFF0"' : ''}>${esc(d.rotulo)}</text>`;
  }).join('');
  const resumo = dados.map((d) => `${d.rotulo} ${fmtBRL(d.valor)}`).join(', ');
  return `<svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="Receita recebida nos últimos 6 meses: ${esc(resumo)}">
    <line x1="${l}" x2="${W - r}" y1="${t + ch + 0.5}" y2="${t + ch + 0.5}" stroke="#22303A"/>${barras}</svg>`;
}
function vFinanceiro() {
  const mes = UI.finMes;
  const pagosMes = S.lancamentos.filter((l) => l.status === 'pago' && mesPagamento(l) === mes);
  const recebido = soma(pagosMes, (l) => l.valor);
  const pendMes = S.lancamentos.filter((l) => l.status !== 'pago' && mesDe(l.vencimento) === mes);
  const aReceberMes = soma(pendMes, (l) => l.valor);
  const atrasadoTotal = soma(S.lancamentos.filter((l) => statusLanc(l) === 'atrasado'), (l) => l.valor);
  const ticket = pagosMes.length ? recebido / pagosMes.length : 0;
  const seis = Array.from({ length: 6 }, (_, i) => addMeses(mes, i - 5)).map((m) => ({
    rotulo: nomeMes(m, false), valor: receitaPaga((l) => mesPagamento(l) === m), atual: m === mes,
  }));

  const porCliente = S.clientes.map((c) => {
    const rm = receitaPaga((l) => l.clienteId === c.id && mesPagamento(l) === mes);
    const rt = receitaPaga((l) => l.clienteId === c.id);
    const h = soma(S.demandas.filter((d) => d.clienteId === c.id), (d) => d.horas);
    return { c, rm, rt, h, vh: h > 0 ? rt / h : null };
  }).sort((a, b) => b.rt - a.rt);

  let lanc = S.lancamentos;
  if (UI.finFiltro === 'mes') lanc = lanc.filter((l) => mesDe(l.vencimento) === mes || (l.status === 'pago' && mesPagamento(l) === mes));
  if (UI.finFiltro === 'aberto') lanc = lanc.filter((l) => l.status !== 'pago');
  lanc = [...lanc].sort((a, b) => (a.vencimento || '').localeCompare(b.vencimento || ''));

  const nav = `<div class="cal-cab"><button type="button" class="btn btn-sec btn-mini" data-acao="fin-mes" data-delta="-1" aria-label="Mês anterior">Anterior</button>
    <h2>${esc(nomeMes(mes))}</h2><button type="button" class="btn btn-sec btn-mini" data-acao="fin-mes" data-delta="1" aria-label="Próximo mês">Próximo</button></div>`;
  return `${cabecalho('Financeiro', 'Atrasado é calculado pela data de vencimento.', `${nav}<button type="button" class="btn btn-pri" data-acao="novo-lancamento">Novo lançamento</button>`)}
  <div class="grade-cards">
    ${card('Recebido no mês', fmtBRL(recebido), `${pagosMes.length} pagamentos`)}
    ${card('A receber no mês', fmtBRL(aReceberMes), `${pendMes.length} lançamentos pendentes`)}
    ${card('Atrasado (todos os meses)', fmtBRL(atrasadoTotal), 'Vencido e não pago', '', atrasadoTotal > 0 ? 'cor-atrasado' : '')}
    ${card('Ticket médio do mês', fmtBRL(ticket), 'Recebido ÷ pagamentos')}
  </div>
  <div class="duas-colunas secao">
    <section class="card"><div class="secao-cab"><h2>Receita dos últimos 6 meses</h2><span class="texto-sec" style="font-size:12px">por data de pagamento</span></div>${graficoBarras(seis)}</section>
    <section><h2 style="margin-bottom:12px">Receita e valor/hora por cliente</h2>
      <div class="tabela-envolve"><table><thead><tr><th>Cliente</th><th class="num">No mês</th><th class="num">Total</th><th class="num">Horas</th><th class="num">Valor/hora real</th></tr></thead>
      <tbody>${porCliente.map((x) => `<tr><td class="nome-cliente">${esc(x.c.nome)}</td><td class="num mono">${fmtBRL(x.rm)}</td><td class="num mono">${fmtBRL(x.rt)}</td><td class="num mono">${decimal.format(x.h)}</td><td class="num mono destaque">${x.vh === null ? '—' : fmtBRL(x.vh)}</td></tr>`).join('')
        || '<tr><td colspan="5" class="vazio">Sem clientes.</td></tr>'}</tbody></table></div>
      <p class="texto-sec" style="font-size:12px;margin-top:8px">Valor/hora real = total recebido do cliente ÷ horas lançadas nas demandas dele.</p>
    </section>
  </div>
  <section class="secao">
    <div class="secao-cab"><h2>Lançamentos</h2>
      <select class="campo-inline" data-ui="finFiltro" aria-label="Filtrar lançamentos">
        ${[['mes', 'Do mês selecionado'], ['aberto', 'Em aberto (todos)'], ['todos', 'Todos']].map(([k, r]) => `<option value="${k}"${UI.finFiltro === k ? ' selected' : ''}>${r}</option>`).join('')}
      </select></div>
    <div class="tabela-envolve"><table><thead><tr><th>Vencimento</th><th>Descrição</th><th>Cliente</th><th class="num">Valor</th><th>Status</th><th>Pago em</th><th></th></tr></thead>
    <tbody>${lanc.map((l) => `<tr class="clicavel" data-acao="editar-lancamento" data-id="${esc(l.id)}">
      <td class="mono">${fmtData(l.vencimento)}</td><td>${esc(l.descricao)}</td><td>${nomeClienteHTML(l.clienteId)}</td>
      <td class="num mono">${fmtBRL(l.valor)}</td><td>${tagStatusLanc(l)}</td><td class="mono texto-sec">${fmtData(l.pagoEm)}</td>
      <td><div class="acoes">${l.status !== 'pago' ? `<button type="button" class="btn btn-sec btn-mini" data-acao="marcar-pago" data-id="${esc(l.id)}">Marcar pago</button>` : ''}</div></td></tr>`).join('')
      || '<tr><td colspan="7" class="vazio">Nenhum lançamento neste filtro.</td></tr>'}</tbody></table></div>
  </section>`;
}

/* ---------- Visão: Calendário ---------- */
function vCalendario() {
  const dono = ehDono();
  const mes = UI.calMes, h = hojeISO();
  const primeiro = `${mes}-01`;
  const ini = inicioSemana(primeiro);
  const ultimo = addDias(`${addMeses(mes, 1)}-01`, -1);
  const fim = addDias(inicioSemana(ultimo), 6);
  const itens = itensAgenda(ini, fim);
  const porDia = {};
  itens.forEach((i) => { (porDia[i.data] = porDia[i.data] || []).push(i); });
  const dias = [];
  for (let d = ini; d <= fim; d = addDias(d, 1)) dias.push(d);
  const cel = dias.map((d) => {
    const its = porDia[d] || [];
    const vis = its.slice(0, 3);
    const chips = vis.map((i) => {
      const cl = i.tipo !== 'evento' && cliente(i.clienteId);
      return `<button type="button" class="cal-chip${i.feito ? ' feito' : ''}" data-acao="abrir-item" data-tipo="${i.tipo}" data-id="${esc(i.id)}" title="${esc(`${cl ? `${cl.nome} · ` : ''}${i.titulo} · ${i.detalhe}`)}">
      <span class="ponto ${i.estado}"></span><span class="t">${cl ? `<span class="nome-cliente">${esc(cl.nome)}</span> · ` : ''}${esc(i.titulo)}</span></button>`;
    }).join('');
    const extra = its.length > 3 ? `<span class="cal-mais">+${its.length - 3}</span>` : '';
    return `<div class="cal-dia${mesDe(d) !== mes ? ' fora' : ''}${d === h ? ' hoje' : ''}"${dono ? ` data-acao="novo-evento-dia" data-data="${d}"` : ''} role="gridcell" aria-label="${fmtData(d)}${its.length ? `, ${its.length} itens` : ''}">
      <span class="cal-num">${Number(d.slice(8))}</span><div class="chips">${chips}${extra}</div></div>`;
  }).join('');
  const doMes = itens.filter((i) => mesDe(i.data) === mes);
  const nav = `<div class="cal-cab"><button type="button" class="btn btn-sec btn-mini" data-acao="cal-mes" data-delta="-1" aria-label="Mês anterior">Anterior</button>
    <h2>${esc(nomeMes(mes))}</h2><button type="button" class="btn btn-sec btn-mini" data-acao="cal-mes" data-delta="1" aria-label="Próximo mês">Próximo</button>
    <button type="button" class="btn btn-fantasma btn-mini" data-acao="cal-hoje">Hoje</button></div>`;
  return `${cabecalho('Calendário', dono ? 'Clique num dia para criar um evento.' : 'Prazos e eventos do mês.', `${nav}${dono ? '<button type="button" class="btn btn-pri" data-acao="novo-evento">Novo evento</button>' : ''}`)}
  <div class="cal" role="grid">${['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((x) => `<div class="cal-dsem" role="columnheader">${x}</div>`).join('')}${cel}</div>
  <div class="legenda"><span><span class="ponto ok"></span>Prazo de demanda</span>${dono ? '<span><span class="ponto financeiro"></span>Vencimento financeiro</span>' : ''}<span><span class="ponto evento"></span>Evento</span><span><span class="ponto atrasado"></span>Atrasado</span></div>
  <section class="secao"><h2>Agenda do mês</h2><ul class="lista" style="margin-top:12px">${doMes.map((i) => linhaAgenda(i)).join('') || '<li class="vazio">Nada neste mês.</li>'}</ul></section>`;
}

/* ---------- Visão: Funil (fora do menu) ---------- */
function vFunil() {
  const total = (k) => soma(S.propostas.filter((p) => p.etapa === k), (p) => p.valor);
  const fech = S.propostas.filter((p) => p.etapa === 'fechado').length, perd = S.propostas.filter((p) => p.etapa === 'perdido').length;
  const conv = fech + perd ? `${Math.round((fech / (fech + perd)) * 100)}%` : '—';
  const colunas = FUNIL.map(([k, r]) => {
    const ps = S.propostas.filter((p) => p.etapa === k);
    return `<section class="coluna" data-coluna="${k}" data-tipo="proposta" aria-label="${r}">
      <div class="coluna-cab"><span>${r}</span><span class="num">${ps.length}</span></div>
      ${ps.map((p) => `<article class="cartao" draggable="true" tabindex="0" role="button" data-drag="proposta" data-id="${esc(p.id)}" data-acao="editar-proposta" aria-label="${esc(p.nome)}">
        <div class="titulo">${esc(p.nome)}</div>
        <div class="linha"><span>${esc(p.contato || '')}</span><span class="mono">${fmtDataCurta(p.data)}</span></div>
        <div class="linha"><span class="mono">${p.valor ? fmtBRL(p.valor) : '—'}</span>
          ${k === 'fechado' && !S.clientes.some((c) => c.nome === p.nome) ? `<button type="button" class="btn btn-sec btn-mini" data-acao="virar-cliente" data-id="${esc(p.id)}">Virar cliente</button>` : ''}</div>
      </article>`).join('')}
      <div class="coluna-rodape">${fmtBRL(total(k))}</div></section>`;
  }).join('');
  return `${cabecalho('Funil de propostas', 'Arraste a proposta entre as etapas.', '<button type="button" class="btn btn-pri" data-acao="nova-proposta">Nova proposta</button>')}
  <div class="grade-cards" style="margin-bottom:24px">
    ${card('Em aberto (estimado)', fmtBRL(total('enviada') + total('conversa')), `${S.propostas.filter((p) => ['enviada', 'conversa'].includes(p.etapa)).length} propostas`)}
    ${card('Fechado', fmtBRL(total('fechado')), `${fech} propostas`)}
    ${card('Taxa de fechamento', conv, 'Fechado ÷ (fechado + perdido)')}
  </div>
  <div class="kanban" style="grid-auto-columns:minmax(232px,1fr)">${colunas}</div>`;
}

/* ---------- Visão: Capacidade ---------- */
function vCapacidade() {
  const meta = num(S.config.metaSemanal);
  const sem0 = inicioSemana(hojeISO());
  const semanas = Array.from({ length: 6 }, (_, i) => addDias(sem0, i * 7)).map((ini) => {
    const fim = addDias(ini, 6);
    const ds = S.demandas.filter((d) => ehISO(d.prazo) && d.prazo >= ini && d.prazo <= fim).sort((a, b) => a.prazo.localeCompare(b.prazo));
    return { ini, fim, ds };
  });
  const acima = semanas.filter((s) => meta > 0 && s.ds.length > meta);
  const metaCampo = ehDono()
    ? `<label class="meta-linha" style="margin:0">Meta de vídeos por semana <input type="number" min="0" step="1" data-config="metaSemanal" value="${esc(meta)}" aria-label="Meta de vídeos por semana"></label>`
    : `<span class="meta-linha" style="margin:0">Meta de vídeos por semana <span class="mono">${esc(meta)}</span></span>`;
  return `${cabecalho('Capacidade', 'Vídeos com prazo em cada semana (segunda a domingo) contra a sua meta.', metaCampo)}
  ${acima.length ? `<div class="alerta"><span class="ponto atencao"></span>${acima.length === 1 ? '1 semana passa' : `${acima.length} semanas passam`} do limite de ${meta} vídeos. Renegocie prazos ou recuse entrada nova.</div>` : ''}
  <div class="semanas">${semanas.map((s, i) => {
    const n = s.ds.length, pct = meta > 0 ? (n / meta) * 100 : 0, over = meta > 0 && n > meta;
    return `<section class="semana" aria-label="Semana de ${fmtData(s.ini)}">
      <div class="semana-cab"><h2>${i === 0 ? 'Esta semana' : i === 1 ? 'Próxima semana' : `Semana de ${fmtDataCurta(s.ini)}`} <span class="texto-sec mono" style="font-weight:400;font-size:12px">${fmtDataCurta(s.ini)} a ${fmtDataCurta(s.fim)}</span></h2>
        <span class="mono ${over ? 'cor-atencao' : n === meta && meta > 0 ? 'destaque' : 'texto-sec'}">${n} / ${meta}${over ? ' · acima do limite' : ''}</span></div>
      ${barra(pct, over ? 'atencao' : '')}
      ${n ? `<ul>${s.ds.map((d) => `<li><button type="button" class="tag ${demandaAtrasada(d) ? 'atrasado' : d.etapa === 'aprovado' ? 'ok' : ''}" style="cursor:pointer;background:transparent" data-acao="editar-demanda" data-id="${esc(d.id)}">${fmtDataCurta(d.prazo)} ${esc(d.titulo)}</button></li>`).join('')}</ul>` : ''}
    </section>`;
  }).join('')}</div>`;
}

const VIEWS = { painel: vPainel, clientes: vClientes, demandas: vDemandas, pacotes: vPacotes, financeiro: vFinanceiro, calendario: vCalendario, capacidade: vCapacidade };
/* vFunil fica no código, fora do menu e das rotas: #funil cai no Painel. Para religar, volte 'funil' a VISOES e VIEWS. */
const podeVer = (v) => !!VIEWS[v] && (ehDono() || !SO_DONO.has(v));

/* ---------- Render e navegação ---------- */
function render() {
  if (!EU) return;
  const main = $('#conteudo');
  const ativo = document.activeElement;
  const foco = ativo && main.contains(ativo) && ativo.dataset ? (ativo.dataset.ui || ativo.dataset.config) : null;
  if (!podeVer(UI.visao)) UI.visao = 'painel';
  main.innerHTML = VIEWS[UI.visao]();
  $('#menu').querySelectorAll('a').forEach((a) => {
    if (a.dataset.visao === UI.visao) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.title = `${rotulo(VISOES, UI.visao)} · Scale Edits Hub`;
  atualizarIndicador();
  if (foco) {
    const el = main.querySelector(`[data-ui="${foco}"], [data-config="${foco}"]`);
    if (el) { el.focus(); if (el.setSelectionRange && el.type === 'search') el.setSelectionRange(el.value.length, el.value.length); }
  }
}
function irPara(visao) {
  UI.visao = podeVer(visao) ? visao : 'painel';
  if (location.hash.slice(1) !== UI.visao) history.replaceState(null, '', `${location.pathname}${location.search}#${UI.visao}`);
  render();
}
function montarMenu() {
  $('#menu').innerHTML = VISOES.filter(([k]) => podeVer(k)).map(([k, r]) => `<li><a href="#${k}" data-visao="${k}">${icone(k)}<span>${r}</span></a></li>`).join('');
}

/* ---------- Eventos ---------- */
const soDono = (fn) => (...a) => { if (!ehDono()) { toast('Só o dono altera isso.', 'atencao'); return undefined; } return fn(...a); };
const ACOES = {
  'nova-demanda': (el) => formDemanda(null, el.dataset.cliente || ''),
  'editar-demanda': (el) => formDemanda(S.demandas.find((d) => d.id === el.dataset.id)),
  'modo-demanda': (el) => { UI.demModo = el.dataset.modo; salvarPreferencias(); render(); },
  'novo-cliente': soDono(() => formCliente()),
  'editar-cliente': soDono((el) => formCliente(cliente(el.dataset.id))),
  'ver-cliente': (el) => {
    const c = cliente(el.dataset.id);
    if (c && UI.clienteStatus !== 'todos' && c.status !== UI.clienteStatus) UI.clienteStatus = 'todos';
    UI.clienteSel = el.dataset.id; if (UI.visao !== 'clientes') irPara('clientes'); else render();
  },
  'renovar-pacote': soDono((el) => renovarPacote(cliente(el.dataset.id))),
  'novo-pacote': soDono(async () => {
    if ((await gravar('pacotes', { id: uid('pk'), nome: 'Novo pacote', videos: 1, valor: 0, rodadas: 2, validade: 30 }, null)).ok) render();
  }),
  'excluir-pacote': soDono(async (el) => {
    const p = pacote(el.dataset.id);
    if (!p) return;
    const usando = S.clientes.filter((c) => c.pacoteId === p.id).length;
    if (!(await confirmar(`Excluir o pacote ${p.nome}?${usando ? ` ${usando} cliente(s) ficam sem pacote atual; o saldo deles não muda.` : ''}`))) return;
    if (!(await apagar('pacotes', p.id))) return;
    S.clientes.forEach((c) => { if (c.pacoteId === p.id) c.pacoteId = ''; }); // o banco faz o mesmo (on delete set null)
    render();
  }),
  'novo-lancamento': soDono(() => formLancamento(null, { vencimento: UI.finMes === hojeISO().slice(0, 7) ? hojeISO() : `${UI.finMes}-01` })),
  'editar-lancamento': soDono((el) => formLancamento(S.lancamentos.find((l) => l.id === el.dataset.id))),
  'marcar-pago': soDono(async (el) => {
    const l = S.lancamentos.find((x) => x.id === el.dataset.id);
    if (!l) return;
    const p = pendentes.get(`lancamentos:${l.id}`);
    const local = Object.assign({}, l, { status: 'pago', pagoEm: hojeISO() });
    trocarNoEstado('lancamentos', local);
    render();
    if ((await gravar('lancamentos', local, p ? p.antigo : l, { manterNaTela: true })).ok) toast(`${l.descricao} marcado como pago.`);
    render();
  }),
  'fin-mes': (el) => { UI.finMes = addMeses(UI.finMes, Number(el.dataset.delta)); render(); },
  'cal-mes': (el) => { UI.calMes = addMeses(UI.calMes, Number(el.dataset.delta)); render(); },
  'cal-hoje': () => { UI.calMes = hojeISO().slice(0, 7); render(); },
  'novo-evento': soDono(() => formEvento(null)),
  'novo-evento-dia': soDono((el) => formEvento(null, el.dataset.data)),
  'abrir-item': (el) => {
    const { tipo, id } = el.dataset;
    if (tipo === 'demanda') formDemanda(S.demandas.find((d) => d.id === id));
    if (tipo === 'lancamento' && ehDono()) formLancamento(S.lancamentos.find((l) => l.id === id));
    if (tipo === 'evento') formEvento(S.eventos.find((e) => e.id === id));
  },
  'nova-proposta': soDono(() => formProposta()),
  'editar-proposta': soDono((el) => formProposta(S.propostas.find((p) => p.id === el.dataset.id))),
  'virar-cliente': soDono(async (el) => {
    const p = S.propostas.find((x) => x.id === el.dataset.id);
    const c = { id: uid('cl'), nome: p.nome, instagram: p.contato && p.contato.startsWith('@') ? p.contato : '', status: 'ativo', inicio: hojeISO(), videosUsados: 0, videosTotal: 0, obs: p.obs || '', estilo: {} };
    const r = await gravar('clientes', c, null);
    if (!r.ok) return;
    UI.clienteSel = c.id;
    irPara('clientes');
    formCliente(r.obj);
  }),
};

let arrastando = null;
function ligarEventos() {
  const main = $('#conteudo');
  main.addEventListener('click', (e) => {
    const alvo = e.target.closest('[data-acao]');
    if (!alvo || !main.contains(alvo)) return;
    if (e.target.closest('select, input') && alvo.tagName !== 'SELECT') return;
    if (alvo.tagName === 'A') e.preventDefault();
    const fn = ACOES[alvo.dataset.acao];
    if (fn) { e.stopPropagation(); fn(alvo, e); }
  });
  main.addEventListener('keydown', (e) => {
    /* No quadro, Espaço é reservado para rolar (segurar e arrastar); o cartão abre com Enter. */
    const espacoNoQuadro = e.key === ' ' && e.target.closest && e.target.closest('.kanban');
    if ((e.key === 'Enter' || (e.key === ' ' && !espacoNoQuadro)) && e.target.matches('.cartao[data-acao]')) {
      e.preventDefault();
      ACOES[e.target.dataset.acao](e.target, e);
    }
  });
  main.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.ui === 'clienteBusca') { UI.clienteBusca = el.value; render(); }
  });
  main.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.dataset.ui && el.dataset.ui !== 'clienteBusca') { UI[el.dataset.ui] = el.value; salvarPreferencias(); render(); return; }
    if (el.dataset.config) {
      if (!ehDono()) return;
      await gravarConfig(el.dataset.config, num(el.value));
      render();
      return;
    }
    if (el.dataset.mover) { await moverDemanda(S.demandas.find((d) => d.id === el.dataset.mover), el.value); return; }
    if (el.dataset.pacote) {
      if (!ehDono()) return;
      const p = pacote(el.dataset.pacote);
      if (!p) return;
      const pend = pendentes.get(`pacotes:${p.id}`);
      const local = Object.assign({}, p, { [el.dataset.campo]: el.type === 'number' ? num(el.value) : el.value.trim() || p.nome });
      trocarNoEstado('pacotes', local);
      await gravar('pacotes', local, pend ? pend.antigo : p, { manterNaTela: true });
      render();
    }
  });

  /* Arrastar e soltar (demandas e propostas) */
  main.addEventListener('dragstart', (e) => {
    const c = e.target.closest('[data-drag]');
    if (!c) return;
    arrastando = { tipo: c.dataset.drag, id: c.dataset.id };
    c.classList.add('arrastando');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', c.dataset.id);
  });
  main.addEventListener('dragend', (e) => {
    const c = e.target.closest('[data-drag]');
    if (c) c.classList.remove('arrastando');
    main.querySelectorAll('.coluna.sobre').forEach((x) => x.classList.remove('sobre'));
    arrastando = null;
  });
  main.addEventListener('dragover', (e) => {
    const col = e.target.closest('.coluna[data-coluna]');
    if (!col || !arrastando || col.dataset.tipo !== arrastando.tipo) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    main.querySelectorAll('.coluna.sobre').forEach((x) => { if (x !== col) x.classList.remove('sobre'); });
    col.classList.add('sobre');
  });
  main.addEventListener('drop', async (e) => {
    const col = e.target.closest('.coluna[data-coluna]');
    if (!col || !arrastando || col.dataset.tipo !== arrastando.tipo) return;
    e.preventDefault();
    const { tipo, id } = arrastando;
    arrastando = null;
    if (tipo === 'demanda') { await moverDemanda(S.demandas.find((d) => d.id === id), col.dataset.coluna); return; }
    if (!ehDono()) { toast('Só o dono altera propostas.', 'atencao'); return; }
    const p = S.propostas.find((x) => x.id === id);
    if (!p || p.etapa === col.dataset.coluna) return;
    const pend = pendentes.get(`propostas:${p.id}`);
    const local = Object.assign({}, p, { etapa: col.dataset.coluna });
    trocarNoEstado('propostas', local);
    render();
    await gravar('propostas', local, pend ? pend.antigo : p, { manterNaTela: true });
    render();
  });

  /* Topo: atualizar, reenviar pendentes, sair */
  $('#btn-atualizar').addEventListener('click', atualizarAgora);
  $('#btn-sair').addEventListener('click', sair);
  $('#indicador-salvo').addEventListener('click', (e) => { if (e.target.closest('[data-topo="reenviar"]')) reenviarPendentes(); });

  window.addEventListener('hashchange', () => { if (EU) irPara(location.hash.slice(1)); });

  /* Atalho N: nova demanda */
  document.addEventListener('keydown', (e) => {
    if (!EU) return;
    if (e.key !== 'n' && e.key !== 'N') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (document.querySelector('dialog[open]')) return;
    e.preventDefault();
    formDemanda();
  });

  window.addEventListener('beforeunload', (e) => { if (pendentes.size) { e.preventDefault(); e.returnValue = ''; } });

  ligarRolagemQuadro(main);
}

/* ---------- Rolagem do quadro: Espaço + arrastar, Shift + roda, trackpad ---------- */
const PAN = { espaco: false, ativo: false, x0: 0, scroll0: 0, el: null, moveu: false };
function focoEmCampo(alvo) {
  return alvo instanceof Element && !!alvo.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]');
}
function quadroVisivel() { return UI.visao === 'demandas' && UI.demModo === 'kanban' ? $('#conteudo .kanban') : null; }
function panTeclaDown(e) {
  if (e.code !== 'Space' && e.key !== ' ') return;
  if (focoEmCampo(e.target) || document.querySelector('dialog[open]') || !quadroVisivel()) return;
  e.preventDefault(); // não rola a página nem "clica" o botão focado
  if (!PAN.espaco) { PAN.espaco = true; document.body.classList.add('modo-pan'); }
}
function panTeclaUp(e) {
  if (e.code !== 'Space' && e.key !== ' ') return;
  if (!PAN.espaco) return;
  e.preventDefault();
  panFim();
  PAN.espaco = false;
  document.body.classList.remove('modo-pan');
}
function panInicio(e) {
  if (!PAN.espaco) { PAN.moveu = false; return; }
  if (e.button !== 0) return;
  const q = e.target instanceof Element && e.target.closest('.kanban');
  if (!q) return;
  e.preventDefault(); // impede arrastar cartão e selecionar texto
  Object.assign(PAN, { ativo: true, x0: e.clientX, scroll0: q.scrollLeft, el: q, moveu: false });
  document.body.classList.add('pan-ativo');
}
function panMove(e) {
  if (!PAN.ativo || !PAN.el) return;
  const dx = e.clientX - PAN.x0;
  if (Math.abs(dx) > 2) PAN.moveu = true;
  PAN.el.scrollLeft = PAN.scroll0 - dx;
}
function panFim() {
  if (!PAN.ativo) return;
  PAN.ativo = false; PAN.el = null;
  document.body.classList.remove('pan-ativo');
}
function panCancelar() { panFim(); PAN.espaco = false; document.body.classList.remove('modo-pan'); }
function panRoda(e) {
  const q = e.target instanceof Element && e.target.closest('.kanban');
  if (!q || !e.shiftKey || e.deltaX !== 0 || e.deltaY === 0) return; // trackpad horizontal (deltaX) segue nativo
  if (q.scrollWidth <= q.clientWidth) return;
  e.preventDefault();
  q.scrollLeft += e.deltaY;
}
function ligarRolagemQuadro(main) {
  document.addEventListener('keydown', panTeclaDown);
  document.addEventListener('keyup', panTeclaUp);
  main.addEventListener('mousedown', panInicio);
  document.addEventListener('mousemove', panMove);
  document.addEventListener('mouseup', panFim);
  window.addEventListener('blur', panCancelar);
  /* Clique durante o modo Espaço não abre o cartão. */
  main.addEventListener('click', (e) => {
    if ((PAN.espaco || PAN.moveu) && e.target instanceof Element && e.target.closest('.kanban')) {
      e.stopImmediatePropagation(); e.preventDefault(); PAN.moveu = false;
    }
  }, true);
  main.addEventListener('wheel', panRoda, { passive: false });
}

/* ---------- Login ---------- */
function mostrarTela(qual, mensagem = '') {
  document.body.dataset.tela = qual; // 'carregando' | 'login' | 'app'
  const erro = $('#login-erro');
  if (erro) erro.textContent = mensagem;
  if (qual === 'login') { const em = $('#login-email'); if (em) setTimeout(() => em.focus(), 0); }
}
function msgLogin(error) {
  const m = String((error && error.message) || error || '');
  if (/invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Sem conexão com o servidor. Verifique a internet.';
  if (/too many|rate limit/i.test(m)) return 'Muitas tentativas. Espere um minuto e tente de novo.';
  return m || 'Não foi possível entrar.';
}
async function entrar(sessao) {
  mostrarTela('carregando');
  const { data: perfil, error } = await sb.from('perfis').select('nome,papel').eq('user_id', sessao.user.id).maybeSingle();
  if (error || !perfil) {
    await sb.auth.signOut();
    mostrarTela('login', error ? `Não foi possível ler seu perfil: ${msgErro(error)}` : 'Seu usuário ainda não tem acesso ao hub. Fale com o Jefferson.');
    return;
  }
  EU = { id: sessao.user.id, email: sessao.user.email, nome: perfil.nome, papel: perfil.papel };
  $('#usuario-nome').textContent = EU.nome;
  $('#usuario-papel').textContent = EU.papel === 'dono' ? 'Dono' : 'Editor';
  document.body.dataset.papel = EU.papel;
  montarMenu();
  try {
    await carregarTudo();
  } catch (e) {
    mostrarTela('app');
    $('#conteudo').innerHTML = `<div class="ficha vazio" role="alert">Não foi possível carregar os dados: ${esc(msgErro(e))}<br><br>
      <button type="button" class="btn btn-pri" onclick="location.reload()">Tentar de novo</button></div>`;
    return;
  }
  mostrarTela('app');
  ligarAoVivo();
  irPara(location.hash.slice(1) || 'painel');
}
async function sair() {
  if (pendentes.size && !(await confirmar(`Há ${pendentes.size} alteração(ões) não salva(s) que serão perdidas. Sair mesmo assim?`, 'Sair'))) return;
  desligarAoVivo();
  pendentes.clear();
  EU = null; S = estadoVazio(); // antes do signOut: o aviso de "sessão terminou" é só para queda de sessão
  await sb.auth.signOut();
  delete document.body.dataset.papel;
  $('#conteudo').innerHTML = '';
  mostrarTela('login');
}
function ligarLogin() {
  const form = $('#form-login');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const btn = $('button[type="submit"]', form);
    btn.disabled = true; btn.textContent = 'Entrando…';
    $('#login-erro').textContent = '';
    let resp;
    try { resp = await sb.auth.signInWithPassword({ email: $('#login-email').value.trim(), password: $('#login-senha').value }); } catch (err) { resp = { error: err }; }
    btn.disabled = false; btn.textContent = 'Entrar';
    if (resp.error) { $('#login-erro').textContent = msgLogin(resp.error); return; }
    $('#login-senha').value = '';
    await entrar(resp.data.session);
  });
}

/* ---------- Início ---------- */
function chaveDeServico(chave) {
  if (/^sb_secret_/.test(chave)) return true;
  try {
    const corpo = chave.split('.')[1];
    return !!corpo && JSON.parse(atob(corpo.replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role';
  } catch { return false; }
}
async function iniciar() {
  ligarLogin();
  const url = String(CFG.SUPABASE_URL || ''), chave = String(CFG.SUPABASE_ANON_KEY || '');
  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    mostrarTela('login', 'Não foi possível carregar a biblioteca do Supabase. Verifique a internet e recarregue a página.');
    return;
  }
  if (!/^https:\/\/.+/.test(url) || !chave || /COLE_AQUI|SEU-PROJETO/.test(url + chave)) {
    mostrarTela('login', 'Hub ainda não configurado: preencha SUPABASE_URL e SUPABASE_ANON_KEY em config.js.');
    return;
  }
  if (chaveDeServico(chave)) {
    mostrarTela('login', 'config.js está com a chave secreta (service_role). Troque pela chave anon/publishable e gere uma nova chave secreta no Supabase.');
    return;
  }
  /* Sessão fica salva neste navegador; só pede login de novo depois de "Sair". */
  sb = window.supabase.createClient(url, chave, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  ligarEventos();
  sb.auth.onAuthStateChange((evento) => {
    /* Sessão expirou ou foi encerrada em outra aba. setTimeout: não chamar o Supabase dentro do callback. */
    if (evento === 'SIGNED_OUT' && EU) setTimeout(() => { desligarAoVivo(); EU = null; S = estadoVazio(); $('#conteudo').innerHTML = ''; mostrarTela('login', 'Sua sessão terminou. Entre de novo.'); }, 0);
  });
  const { data } = await sb.auth.getSession();
  if (data && data.session) await entrar(data.session);
  else mostrarTela('login');
}
iniciar();
