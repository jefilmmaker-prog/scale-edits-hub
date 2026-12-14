/* Scale Edits Hub — dados no Supabase (fonte única), login por e-mail e senha, atualização ao vivo. */
'use strict';

/* ---------- Constantes ---------- */
const CFG = window.SCALE_HUB_CONFIG || {};
const PREF = 'scaleEditsHub.pref.v1'; // só preferência de interface (filtros e modo do quadro)
const ETAPAS = [
  ['bruto', 'Bruto recebido'], ['edicao', 'Em edição'], ['revisao', 'Revisão do cliente'], ['aprovado', 'Aprovado'],
];
const STATUS_PROP = [['rascunho', 'Rascunho'], ['enviada', 'Enviada'], ['visualizada', 'Visualizada'], ['aprovada', 'Aprovada'], ['paga', 'Paga'], ['recusada', 'Recusada']];
const STATUS_PEDIDO = [['novo', 'Novos'], ['proposta_enviada', 'Proposta enviada'], ['fechado', 'Fechados'], ['perdido', 'Perdidos']];
const CANAIS = [['whatsapp', 'WhatsApp'], ['instagram', 'Instagram'], ['indicacao', 'Indicação'], ['outro', 'Outro']];
const COMPLEXIDADES = [['simples', 'Simples'], ['media', 'Média'], ['alta', 'Alta']];
/* Tabela do Jefferson, usada quando pacotes_valor ainda está vazio. */
const TABELA_PADRAO = [{ nome: 'Avulso', videos: 1, valor: 100 }, { nome: 'Pacote 10', videos: 10, valor: 800 }, { nome: 'Pacote 20', videos: 20, valor: 1400 }, { nome: 'Pacote 30', videos: 30, valor: 1800 }];
const COMPLEX_PADRAO = { simples: 1, media: 1.2, alta: 1.5 };
/* Endereço público da proposta (página do construtor B). O token vem do banco. */
const URL_PROPOSTA = 'https://jefilmmaker-prog.github.io/scale-edits-hub/p.html';
const PRIORIDADES = [['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']];
const TIPOS_EVENTO = [['gravacao', 'Gravação'], ['captacao', 'Captação'], ['reuniao', 'Reunião'], ['outro', 'Outro']];
const STATUS_CLIENTE = [['ativo', 'Ativo'], ['cortesia', 'Cortesia / troca'], ['pausado', 'Pausado'], ['encerrado', 'Encerrado']];
const FILTRO_CLIENTES = [['ativo', 'Ativos'], ['cortesia', 'Cortesia / troca'], ['pausado', 'Pausados'], ['encerrado', 'Encerrados'], ['todos', 'Todos']];
const NOME_DONO = 'Jefferson';
/* No banco o status continua 'pago'; na tela aparece "Recebido". */
const STATUS_LANC = [['pendente', 'Pendente'], ['pago', 'Recebido']];
/* Tipo de serviço da demanda e contrato do cliente (Pacote, Por job ou Mensal por vídeo). */
const TIPOS_SERVICO = [['reels', 'Reels'], ['vsl', 'VSL'], ['criativo', 'Criativo'], ['corte', 'Corte'], ['podcast', 'Podcast'], ['outro', 'Outro']];
const CONTRATOS = [['pacote', 'Pacote (saldo de vídeos)'], ['job', 'Por job (cobra cada job)'], ['mensal', 'Mensal por vídeo (cobra os entregues no mês)']];
const FORMAS_PAGAMENTO = [['', 'Não definida'], ['Pix à vista', 'Pix à vista'], ['50% no início e 50% na entrega', '50% no início e 50% na entrega'], ['Pix na entrega', 'Pix na entrega'], ['Outra', 'Outra']];

const ICONES = {
  painel: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  clientes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
  demandas: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>',
  pacotes: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  financeiro: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  funil: '<path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/>',
  capacidade: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/>',
  studio: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  calculadora: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
  orcamentos: '<path d="M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/>',
  propostas: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  faturamento: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  configuracoes: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
};
/* Menu em grupos. O Funil antigo saiu: as propostas agora são a tela Propostas. */
const MENU = [
  ['', [['studio', 'Studio'], ['demandas', 'Demandas'], ['clientes', 'Clientes'], ['calendario', 'Calendário'], ['capacidade', 'Capacidade']]],
  ['Ferramentas', [['calculadora', 'Calculadora'], ['orcamentos', 'Orçamentos'], ['propostas', 'Propostas'], ['pacotes', 'Pacotes']]],
  ['Dinheiro', [['financeiro', 'Financeiro'], ['faturamento', 'Faturamento']]],
  ['Conta', [['configuracoes', 'Configurações']]],
];
const VISOES = MENU.flatMap(([, itens]) => itens);
/* Visões que o editor não vê (tudo que envolve dinheiro, preço ou venda). */
const SO_DONO = new Set(['financeiro', 'faturamento', 'calculadora', 'orcamentos', 'propostas', 'configuracoes']);

/* Mapa entre o objeto do app (camelCase, igual ao backup) e a coluna do banco.
   Tipos: txt, data, data0, ref, int, num, num0, bool, json. Igual ao supabase/_comum.py. */
const MAPA = {
  pacotes: [['id', 'id', 'txt'], ['nome', 'nome', 'txt'], ['videos', 'videos', 'int'], ['rodadas', 'rodadas', 'int'], ['validade', 'validade', 'int']],
  clientes: [['id', 'id', 'txt'], ['nome', 'nome', 'txt'], ['instagram', 'instagram', 'txt'], ['whatsapp', 'whatsapp', 'txt'], ['email', 'email', 'txt'],
    ['nicho', 'nicho', 'txt'], ['inicio', 'inicio', 'data'], ['status', 'status', 'txt'], ['pacoteId', 'pacote_id', 'ref'], ['pacoteInicio', 'pacote_inicio', 'data'],
    ['videosUsados', 'videos_usados', 'int'], ['videosTotal', 'videos_total', 'int'], ['estilo', 'estilo', 'json'], ['pastaBruto', 'pasta_bruto', 'txt'],
    ['pastaEntrega', 'pasta_entrega', 'txt'], ['obs', 'obs', 'txt'], ['contrato', 'contrato', 'txt'],
    /* Mensal por vídeo: dia de cobrança (1-31). O valor por vídeo fica em clientes_valor (só dono). */
    ['diaCobranca', 'dia_cobranca', 'num0']],
  demandas: [['id', 'id', 'txt'], ['titulo', 'titulo', 'txt'], ['clienteId', 'cliente_id', 'ref'], ['prazo', 'prazo', 'data'], ['etapa', 'etapa', 'txt'],
    ['rodada', 'rodada', 'int'], ['limite', 'limite', 'int'], ['horas', 'horas', 'num'], ['prioridade', 'prioridade', 'txt'],
    ['obs', 'obs', 'txt'], ['criado', 'criado', 'data'], ['aprovadoEm', 'aprovado_em', 'data0'], ['baixouSaldo', 'baixou_saldo', 'bool'], ['pacoteFechado', 'pacote_fechado', 'bool'],
    ['tipo', 'tipo', 'txt'], ['avulso', 'avulso', 'bool']],
  lancamentos: [['id', 'id', 'txt'], ['clienteId', 'cliente_id', 'ref'], ['descricao', 'descricao', 'txt'], ['valor', 'valor', 'num'], ['vencimento', 'vencimento', 'data'],
    ['status', 'status', 'txt'], ['pagoEm', 'pago_em', 'data0'], ['demandaId', 'demanda_id', 'ref'], ['forma', 'forma', 'txt'],
    /* ciclo = pacote_inicio do cliente quando o lançamento entrou (vazio = job ou lançamento solto). */
    ['ciclo', 'ciclo', 'data0']],
  eventos: [['id', 'id', 'txt'], ['titulo', 'titulo', 'txt'], ['tipo', 'tipo', 'txt'], ['data', 'data', 'data'], ['hora', 'hora', 'txt'], ['obs', 'obs', 'txt']],
  /* Proposta (só dono). O token é gerado pelo banco; visualizada/aprovada vêm das funções públicas. */
  propostas: [['id', 'id', 'txt'], ['token', 'token', 'txt'], ['pedidoId', 'pedido_id', 'ref'], ['clienteId', 'cliente_id', 'ref'], ['clienteNome', 'cliente_nome', 'txt'],
    ['titulo', 'titulo', 'txt'], ['carta', 'carta', 'txt'], ['objetivos', 'objetivos', 'lista'], ['passos', 'passos', 'lista'], ['ficha', 'ficha', 'json'],
    ['trabalhos', 'trabalhos', 'lista'], ['entregas', 'entregas', 'json'], ['cronograma', 'cronograma', 'lista'], ['rodadas', 'rodadas', 'int'],
    ['valor', 'valor', 'num0'], ['pagamento', 'pagamento', 'txt'], ['validade', 'validade', 'data0'], ['status', 'status', 'txt'],
    ['enviadaEm', 'enviada_em', 'ts'], ['visualizadaEm', 'visualizada_em', 'ts'], ['aprovadaEm', 'aprovada_em', 'ts'], ['aprovadaPor', 'aprovada_por', 'txt'],
    ['pagaEm', 'paga_em', 'ts']],
  /* Fila de orçamentos (só dono). */
  pedidos: [['id', 'id', 'txt'], ['criadoEm', 'criado_em', 'ts'], ['nome', 'nome', 'txt'], ['canal', 'canal', 'txt'], ['mensagem', 'mensagem', 'txt'],
    ['status', 'status', 'txt'], ['motivoPerda', 'motivo_perda', 'txt'], ['clienteId', 'cliente_id', 'ref'], ['propostaId', 'proposta_id', 'ref']],
};
/* Dinheiro fica em tabelas separadas que só o dono lê (RLS). O editor nunca recebe esses campos. */
const VALOR_SEPARADO = {
  demandas: { tabela: 'demandas_valor', chave: 'demanda_id', tipo: 'num0' },
  pacotes: { tabela: 'pacotes_valor', chave: 'pacote_id', tipo: 'num' },
  clientes: { tabela: 'clientes_valor', chave: 'cliente_id', tipo: 'num0' }, // valor por vídeo (mensal)
};
const TABELA_DE_VALOR = { demandas_valor: 'demandas', pacotes_valor: 'pacotes', clientes_valor: 'clientes' };
const SO_DONO_TABELAS = new Set(['lancamentos', 'propostas', 'pedidos']);
/* Tabelas novas da proposta: se o banco ainda não tiver, o hub abre sem elas e avisa. */
const TABELAS_NOVAS = new Set(['propostas', 'pedidos']);
const MAPA_CONFIG = [['metaMensal', 'meta_mensal', 'num', 'config_financeiro'], ['metaSemanal', 'meta_semanal', 'int', 'config'], ['ultimoBackup', 'ultimo_backup', 'data0', 'config'],
  /* Perfil público (o editor lê). */
  ['nomePublico', 'nome_publico', 'txt', 'config'], ['fotoUrl', 'foto_url', 'txt', 'config'], ['disponivel', 'disponivel', 'boolSim', 'config'],
  ['vagasMes', 'vagas_mes', 'num0', 'config'], ['whatsapp', 'whatsapp', 'txt', 'config'],
  /* Pix e ajustes da calculadora (só dono). */
  ['pixChave', 'pix_chave', 'txt', 'config_financeiro'], ['pixNome', 'pix_nome', 'txt', 'config_financeiro'], ['pixCidade', 'pix_cidade', 'txt', 'config_financeiro'],
  ['extraRodada', 'extra_rodada', 'num', 'config_financeiro'], ['urgenciaPct', 'urgencia_pct', 'num', 'config_financeiro'], ['complexidade', 'complexidade', 'json', 'config_financeiro']];
const ENTIDADES = Object.keys(MAPA);
/* Colunas que só o banco escreve (regra do saldo, trigger em demandas). */
const SO_BANCO = {
  demandas: new Set(['aprovado_em', 'baixou_saldo', 'pacote_fechado']),
  propostas: new Set(['token', 'visualizada_em', 'aprovada_em', 'aprovada_por']),
};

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
  if (tipo === 'bool' || tipo === 'boolSim') return !!v;
  if (tipo === 'json') return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  if (tipo === 'lista') return Array.isArray(v) ? v : [];
  if (tipo === 'ts') return typeof v === 'string' && v.trim() && !Number.isNaN(Date.parse(v)) ? v : null;
  return v === null || v === undefined ? '' : String(v);
}
function doBanco(v, tipo) {
  if (tipo === 'data' || tipo === 'ref') return v || '';
  if (tipo === 'data0') return v || null;
  if (tipo === 'bool') return !!v;
  if (tipo === 'boolSim') return v === null || v === undefined ? true : !!v;
  if (tipo === 'json') return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  if (tipo === 'lista') return Array.isArray(v) ? v : [];
  if (tipo === 'ts') return v || null;
  if ((tipo === 'int' || tipo === 'num') && (v === null || v === undefined)) return 0;
  if (tipo === 'int' || tipo === 'num' || tipo === 'num0') return v === null || v === undefined ? null : Number(v);
  return v ?? '';
}
function objDe(ent, linha) {
  const o = {};
  for (const [campo, col, tipo] of MAPA[ent]) o[campo] = doBanco(linha[col], tipo);
  if (ent === 'clientes') o.estilo = Object.assign({ fonte: '', lut: '', legenda: '', trilha: '', referencias: '', skills: '' }, o.estilo || {});
  if (ent === 'clientes' && o.contrato !== 'job' && o.contrato !== 'mensal') o.contrato = 'pacote';
  if (ent === 'demandas' && !TIPOS_SERVICO.some(([k]) => k === o.tipo)) o.tipo = 'reels';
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
  return { config: { metaSemanal: 0, ultimoBackup: null }, clientes: [], pacotes: [], demandas: [], lancamentos: [], eventos: [], propostas: [], pedidos: [] };
}
let S = estadoVazio();
let sb = null; // cliente Supabase
let EU = null; // { id, email, nome, papel }
let canal = null;
const ehDono = () => !!EU && EU.papel === 'dono';
const UI = Object.assign({
  visao: 'studio', clienteSel: null, clienteBusca: '', clienteStatus: 'ativo',
  demFiltro: '', demModo: 'kanban', calMes: hojeISO().slice(0, 7), finMes: hojeISO().slice(0, 7), finFiltro: 'mes',
  /* Telas novas: calculadora, assistente de proposta (3 passos), proposta aberta e aba de orçamentos. */
  calc: null, wiz: null, propSel: null, rasc: null, pedAba: 'novo',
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
/* Contrato: "Pacote" (saldo de vídeos) ou "Por job" (cada job cobrado à parte). */
const porJob = (c) => !!c && c.contrato === 'job';
/* Mensal por vídeo: sem saldo de pacote; aprovado conta como entregue no ciclo (regra do saldo no banco). */
const mensal = (c) => !!c && c.contrato === 'mensal';
const entreguesCiclo = (c) => S.demandas.filter((d) => d.clienteId === c.id && d.etapa === 'aprovado' && d.baixouSaldo && !d.pacoteFechado).length;
/* Dia de cobrança no mês corrente (mês sem esse dia usa o último dia). Igual a fechar_mes no banco. */
function dataCobranca(c) {
  const dia = Math.round(num(c.diaCobranca));
  if (!(dia >= 1 && dia <= 31)) return null;
  const h = hojeISO(), y = Number(h.slice(0, 4)), m = Number(h.slice(5, 7));
  const ult = new Date(y, m, 0).getDate();
  return `${h.slice(0, 7)}-${pad(Math.min(dia, ult))}`;
}
const nVideos = (n) => `${n} ${n === 1 ? 'vídeo' : 'vídeos'}`;
/* Linhas do mensal: entregues (todos veem) e a receber (só dono). */
function linhasMensal(c) {
  const n = entreguesCiclo(c);
  let h = `<dt>Entregues no mês</dt><dd><span class="mono">${nVideos(n)}</span> <span class="texto-sec">(aprovados desde ${fmtData(c.pacoteInicio)})</span></dd>`;
  if (ehDono()) {
    const dc = dataCobranca(c);
    h += `<dt>A receber${dc ? ` dia ${dc.slice(8)}` : ''}</dt><dd class="mono">${n} × ${c.valor === null || c.valor === undefined ? '<span class="cor-atencao">valor por vídeo não definido</span>' : fmtBRL(c.valor)} = <strong>${fmtBRL(n * num(c.valor))}</strong></dd>`;
  }
  return h;
}
function contratoTexto(c) {
  if (!c) return '—';
  if (porJob(c)) return 'Por job';
  if (mensal(c)) return `Mensal por vídeo (${entreguesCiclo(c)} no mês)`;
  const p = pacote(c.pacoteId);
  if (!p) return 'Pacote (nenhum escolhido)';
  const s = saldo(c);
  return `${p.nome} (${s.u}/${s.t})`;
}
/* Recebido do pacote atual (só dono): lançamentos pagos do ciclo = pacote_inicio, fora de job. */
function recebidoPacote(c) {
  if (!ehDono() || !c || porJob(c) || !ehISO(c.pacoteInicio)) return null;
  if (mensal(c)) {
    /* Mensal: o mês fechado mais recente (maior ciclo com lançamento, fora de job). */
    const ls = S.lancamentos.filter((l) => l.clienteId === c.id && ehISO(l.ciclo) && !l.demandaId);
    const ciclo = ls.reduce((a, l) => (l.ciclo > a ? l.ciclo : a), '');
    const doCiclo = ls.filter((l) => l.ciclo === ciclo);
    const y = soma(doCiclo, (l) => l.valor), x = soma(doCiclo.filter((l) => l.status === 'pago'), (l) => l.valor);
    return { x, y, falta: Math.max(y - x, 0), pct: y > 0 ? (x / y) * 100 : 0, ciclo };
  }
  const p = pacote(c.pacoteId);
  if (!p) return null;
  const y = num(p.valor);
  const x = receitaPaga((l) => l.clienteId === c.id && l.ciclo === c.pacoteInicio && !l.demandaId);
  return { x, y, falta: Math.max(y - x, 0), pct: y > 0 ? (x / y) * 100 : 0 };
}
function linhaRecebido(c, comBotao) {
  const r = recebidoPacote(c);
  if (!r) return '';
  const btn = comBotao ? `<div style="margin-top:6px"><button type="button" class="btn btn-pri btn-mini" data-acao="registrar-recebimento" data-id="${esc(c.id)}">Registrar recebimento</button></div>` : '';
  if (mensal(c) && !r.ciclo) return `<dt>Recebido</dt><dd><span class="mono">R$ 0,00</span> · <span class="texto-sec">nenhum mês fechado ainda</span>${btn}</dd>`;
  if (mensal(c)) return `<dt>Recebido</dt><dd><span class="mono">${fmtBRL(r.x)} de ${fmtBRL(r.y)}</span> <span class="texto-sec">(último mês fechado, iniciado em ${fmtData(r.ciclo)})</span> · <span class="${r.falta > 0 ? 'texto-sec' : 'cor-ok'}">${r.falta > 0 ? `falta <span class="mono">${fmtBRL(r.falta)}</span>` : 'quitado'}</span>${barra(r.pct)}${btn}</dd>`;
  return `<dt>Recebido</dt><dd><span class="mono">${fmtBRL(r.x)} de ${fmtBRL(r.y)}</span> · <span class="${r.falta > 0 ? 'texto-sec' : 'cor-ok'}">${r.falta > 0 ? `falta <span class="mono">${fmtBRL(r.falta)}</span>` : 'pacote quitado'}</span>${barra(r.pct)}${btn}</dd>`;
}
function tagContrato(c) { return `<span class="tag tag-contrato${porJob(c) ? ' job' : ''}">${esc(contratoTexto(c))}</span>`; }
/* Job avulso: marcado na demanda ou de cliente "Por job". Nunca baixa saldo de pacote (regra no banco). */
const ehJob = (d) => !!d && (d.avulso || porJob(cliente(d.clienteId)));
const lancDoJob = (id) => S.lancamentos.filter((l) => l.demandaId === id);
function tagTipo(t) { return `<span class="tag tag-tipo">${esc(rotulo(TIPOS_SERVICO, t || 'reels'))}</span>`; }
function tagAvulso(d) { return ehJob(d) ? '<span class="tag tag-avulso">Avulso</span>' : ''; }

function tagStatusLanc(l) {
  const s = statusLanc(l);
  const cls = s === 'pago' ? 'ok' : s === 'atrasado' ? 'atrasado' : '';
  return `<span class="tag ${cls}">${s === 'pago' ? 'Recebido' : s === 'atrasado' ? 'Atrasado' : 'Pendente'}</span>`;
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
async function gravarConfig(campo, valor) { return gravarConfigVarios({ [campo]: valor }); }
/* Grava vários ajustes de uma vez (config e/ou config_financeiro, linha única id=1). */
async function gravarConfigVarios(valores) {
  const porTabela = {};
  for (const [campo, v] of Object.entries(valores)) {
    const par = MAPA_CONFIG.find(([c]) => c === campo);
    if (!par || (par[3] === 'config_financeiro' && !ehDono())) continue;
    (porTabela[par[3]] = porTabela[par[3]] || []).push([campo, v, par]);
  }
  let tudoOk = true;
  for (const [tabela, itens] of Object.entries(porTabela)) {
    const linha = {};
    const antigos = {};
    for (const [campo, v, par] of itens) { antigos[campo] = S.config[campo]; S.config[campo] = v; linha[par[1]] = paraBanco(v, par[2]); }
    indicador.salvando++; atualizarIndicador();
    let resp;
    try { resp = await sb.from(tabela).update(linha).eq('id', 1).select().single(); } catch (e) { resp = { error: e }; }
    indicador.salvando--;
    if (resp.error) {
      toast(`Ajuste não salvo: ${msgErro(resp.error)}`, 'erro');
      for (const [campo] of itens) pendentes.set(`config:${campo}`, { ent: 'config', id: campo, antigo: antigos[campo] });
      tudoOk = false;
      continue;
    }
    for (const [campo] of itens) pendentes.delete(`config:${campo}`);
    S.config = Object.assign({}, S.config, configDe(resp.data, tabela));
  }
  atualizarIndicador(tudoOk ? 'Salvo' : undefined);
  return tudoOk;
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
const avisosBanco = new Set(); // tabelas novas que o banco ainda não tem
async function lerTabelaNova(t) {
  try { return await lerTabela(t); } catch (e) {
    /* Tabela ainda não criada no banco (schema novo não rodado): abre sem ela. */
    if (['42P01', 'PGRST205', 'PGRST204'].includes(e && e.code) || /does not exist|not find the table|não existe/i.test(String(e && e.message))) {
      avisosBanco.add(t);
      return [];
    }
    throw e;
  }
}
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
    ...tabelas.map((t) => (TABELAS_NOVAS.has(t) ? lerTabelaNova(t) : lerTabela(t))),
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
  const atalhos = c.atalhos ? `<div class="barra-ferramentas">${c.atalhos.map(([r, val]) => `<button type="button" class="btn btn-fantasma btn-mini" data-atalho="${esc(c.nome)}" data-valor="${esc(val)}">${esc(r)}</button>`).join('')}</div>` : '';
  return `<div class="form-campo${c.inteiro ? ' inteiro' : ''}"><label for="${id}">${esc(c.rotulo)}${c.obrigatorio ? ' <span class="obrig" aria-hidden="true">*</span>' : ''}</label>${input}${atalhos}</div>`;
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
  dlg.querySelectorAll('[data-atalho]').forEach((b) => b.addEventListener('click', () => {
    const campo = form.elements.namedItem(b.dataset.atalho);
    if (campo) { campo.value = b.dataset.valor; campo.focus(); }
  }));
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
    else if (depois.baixouSaldo && !(antes && antes.baixouSaldo) && c && mensal(c)) toast(`${c.nome}: ${nVideos(entreguesCiclo(c))} entregues no mês.`);
    else if (depois.baixouSaldo && !(antes && antes.baixouSaldo) && c) {
      const s = saldo(c);
      if (s.u > s.t) toast(`${c.nome} passou do pacote: ${s.u} de ${s.t} vídeos usados.`, 'atencao');
      else toast(`Saldo de ${c.nome}: ${s.r} ${s.r === 1 ? 'vídeo restante' : 'vídeos restantes'}.`, s.r <= 2 ? 'atencao' : '');
    }
  }
  if (etapaAntes === 'aprovado' && depois.etapa !== 'aprovado') {
    if (antes && antes.baixouSaldo && !depois.baixouSaldo && antes.clienteId === depois.clienteId && c) toast(mensal(c) ? `1 vídeo saiu dos entregues do mês de ${c.nome}.` : `1 vídeo devolvido ao saldo de ${c.nome}.`);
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
  /* Job avulso: o banco ajusta valor e vencimento do lançamento pendente; traz para a tela. */
  if (ehDono() && (ehJob(r.obj) || (antes && ehJob(antes)))) await recarregarLancamentosDoJob(r.obj.id);
  avisosDemanda(antes, r.obj);
  return r.obj;
}
async function recarregarLancamentosDoJob(id) {
  if (!ehDono() || !id) return;
  const { data, error } = await sb.from('lancamentos').select('*').eq('demanda_id', id);
  if (error) { toast(`Financeiro não atualizado na tela: ${msgErro(error)}. Clique em Atualizar.`, 'atencao'); return; }
  S.lancamentos = S.lancamentos.filter((l) => l.demandaId !== id || pendentes.has(`lancamentos:${l.id}`));
  data.forEach((l) => { if (!pendentes.has(`lancamentos:${l.id}`)) trocarNoEstado('lancamentos', objDe('lancamentos', l)); });
}
/* Novo job avulso (só dono): demanda + valor + lançamento a receber, numa transação no banco. */
function formJob(clientePadrao = '') {
  if (!ehDono()) return;
  if (!S.clientes.length) { toast('Cadastre um cliente antes de criar o job.', 'atencao'); return; }
  abrirForm({
    titulo: 'Novo job avulso',
    rotuloSalvar: 'Criar job',
    valores: { clienteId: clientePadrao, tipo: 'vsl', forma: '' },
    campos: [
      { nome: 'clienteId', rotulo: 'Cliente', tipo: 'select', obrigatorio: true, opcoes: opcoesClientes(clientePadrao) },
      { nome: 'tipo', rotulo: 'Tipo de serviço', tipo: 'select', opcoes: TIPOS_SERVICO },
      { nome: 'titulo', rotulo: 'Título', obrigatorio: true, inteiro: true, placeholder: 'Ex.: VSL Camila - Lead 1' },
      { nome: 'valor', rotulo: 'Valor do job (R$)', tipo: 'number', obrigatorio: true },
      { nome: 'prazo', rotulo: 'Prazo (vira o vencimento)', tipo: 'date' },
      { nome: 'forma', rotulo: 'Forma de pagamento', tipo: 'select', opcoes: FORMAS_PAGAMENTO, inteiro: true },
    ],
    async aoSalvar(v) {
      if (!(num(v.valor) > 0)) { toast('Informe o valor do job.', 'atencao'); return false; }
      const { data, error } = await sb.rpc('criar_job_avulso', {
        p_cliente: v.clienteId, p_tipo: v.tipo || 'vsl', p_titulo: v.titulo, p_valor: num(v.valor), p_prazo: v.prazo || null, p_forma: v.forma || null,
      });
      if (error) { toast(`Job não criado: ${msgErro(error)}`, 'erro'); return false; }
      try { await carregarTudo(); } catch (e) { toast(`Job criado, mas a tela não atualizou: ${msgErro(e)}. Clique em Atualizar.`, 'atencao'); }
      UI.ultimoJob = data;
      toast(`Job criado: ${fmtBRL(v.valor)} a receber de ${nomeCliente(v.clienteId)} no Financeiro.`);
      return true;
    },
  });
}
/* Job avulso que já tem valor mas ainda não tem lançamento (ex.: demanda antiga marcada como avulsa). */
async function lancarJob(d) {
  if (!ehDono() || !d) return;
  if (!(await confirmar(`Lançar ${fmtBRL(d.valor)} a receber de ${nomeCliente(d.clienteId)} no Financeiro, com vencimento ${ehISO(d.prazo) ? fmtData(d.prazo) : 'hoje'}?`, 'Lançar'))) return;
  const { error } = await sb.rpc('job_avulso_lancar', { p_demanda: d.id, p_forma: null });
  if (error) { toast(`Não lançou: ${msgErro(error)}`, 'erro'); return; }
  await recarregarLancamentosDoJob(d.id);
  toast('Lançamento a receber criado.');
  render();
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
  const dono = ehDono();
  const base = d || { clienteId: clientePadrao || UI.demFiltro || '', etapa: 'bruto', prioridade: 'media', rodada: 0, tipo: 'reels' };
  const novaDeJob = nova && porJob(cliente(base.clienteId));
  const valores = Object.assign({}, base, { avulso: (base.avulso || novaDeJob) ? 'sim' : 'nao' });
  const detalhes = [
    { nome: 'etapa', rotulo: 'Etapa', tipo: 'select', opcoes: ETAPAS },
    { nome: 'prioridade', rotulo: 'Prioridade', tipo: 'select', opcoes: PRIORIDADES },
    ...(dono ? [
      { nome: 'avulso', rotulo: 'Contrato desta demanda', tipo: 'select', opcoes: [['nao', 'Conta no pacote do cliente'], ['sim', 'Job avulso (cobra à parte, não baixa saldo)']] },
      { nome: 'valor', rotulo: 'Valor (R$)', tipo: 'number' },
    ] : []),
    { nome: 'horas', rotulo: 'Tempo gasto (horas)', tipo: 'number', passo: '0.25' },
    { nome: 'rodada', rotulo: 'Rodada de revisão atual', tipo: 'number', passo: '1' },
    { nome: 'limite', rotulo: 'Limite de rodadas', tipo: 'number', passo: '1', placeholder: 'Do pacote do cliente' },
    { nome: 'obs', rotulo: 'Observações', tipo: 'textarea', inteiro: true },
  ];
  abrirForm({
    titulo: nova ? 'Nova demanda' : 'Editar demanda',
    valores,
    campos: [
      { nome: 'titulo', rotulo: 'Título', obrigatorio: true, inteiro: true, placeholder: 'Ex.: Reels do procedimento' },
      { nome: 'clienteId', rotulo: 'Cliente', tipo: 'select', obrigatorio: true, opcoes: opcoesClientes(base.clienteId) },
      { nome: 'tipo', rotulo: 'Tipo de serviço', tipo: 'select', opcoes: TIPOS_SERVICO },
      { nome: 'prazo', rotulo: 'Prazo', tipo: 'date', obrigatorio: true },
      { detalhes: 'Mais detalhes (opcional)', aberto: !nova, campos: detalhes },
    ],
    async aoSalvar(v) {
      if (v.limite === null) { const p = pacote(cliente(v.clienteId)?.pacoteId); v.limite = p ? num(p.rodadas) : 2; }
      v.rodada = v.rodada ?? 0;
      v.etapa = v.etapa || 'bruto';
      v.tipo = v.tipo || 'reels';
      if (dono) v.avulso = v.avulso === 'sim'; else delete v.avulso; // só o dono marca job avulso (o banco garante)
      if (nova) {
        const obj = Object.assign({ id: uid('dm'), criado: hojeISO() }, v);
        const salvo = await gravarDemanda(obj, null);
        if (!salvo) return false;
        toast(dono && ehJob(salvo) && num(salvo.valor) > 0
          ? 'Demanda criada como job avulso. Para lançar o valor a receber, use "Lançar a receber" em Pacotes > Jobs avulsos (ou crie pelo botão "Novo job avulso").'
          : 'Demanda criada.', dono && ehJob(salvo) && num(salvo.valor) > 0 ? 'atencao' : '');
      } else {
        const atual = S.demandas.find((x) => x.id === d.id) || d;
        const p = pendentes.get(`demandas:${d.id}`);
        const obj = Object.assign({}, atual, v);
        const salvo = await gravarDemanda(obj, p ? p.antigo : atual);
        if (!salvo) return false;
        if (dono && ehJob(salvo) && num(salvo.valor) > 0 && !lancDoJob(salvo.id).length) {
          toast('Este job ainda não tem lançamento a receber. Em Pacotes > Jobs avulsos, use "Lançar a receber".', 'atencao');
        }
      }
      return true;
    },
    aoExcluir: nova ? null : async () => {
      const contada = d.baixouSaldo && !d.pacoteFechado;
      const pend = dono ? lancDoJob(d.id).filter((l) => l.status !== 'pago') : [];
      const pagos = dono ? lancDoJob(d.id).filter((l) => l.status === 'pago') : [];
      const extraFin = `${pend.length ? ` O lançamento pendente de ${fmtBRL(soma(pend, (l) => l.valor))} sai do Financeiro.` : ''}${pagos.length ? ' O que já foi recebido continua no Financeiro.' : ''}`;
      if (!(await confirmar(`Excluir a demanda "${d.titulo}"?${contada ? ' Ela já foi contada no pacote: 1 vídeo volta para o saldo do cliente.' : ''}${extraFin}`))) return false;
      if (!(await apagar('demandas', d.id))) return false;
      if (contada) await recarregarClientes([d.clienteId]); // o banco devolveu o vídeo (trigger ao apagar)
      /* O banco apagou o pendente do job e soltou o pago (on delete set null). */
      if (dono) S.lancamentos = S.lancamentos.filter((l) => !(l.demandaId === d.id && l.status !== 'pago')).map((l) => (l.demandaId === d.id ? Object.assign({}, l, { demandaId: '' }) : l));
      return true;
    },
  });
}

function formCliente(c) {
  if (!ehDono()) { toast('Só o dono altera clientes.', 'atencao'); return; }
  const nova = !c;
  const base = c ? Object.assign({}, c, Object.fromEntries(Object.entries(c.estilo || {}).map(([k, v]) => [`estilo_${k}`, v])))
    : { status: 'ativo', inicio: hojeISO(), videosUsados: 0, contrato: 'pacote' };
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
      { secao: 'Contrato' },
      { nome: 'contrato', rotulo: 'Como este cliente paga', tipo: 'select', opcoes: CONTRATOS, inteiro: true },
      { nome: 'pacoteId', rotulo: 'Pacote atual (se for Pacote)', tipo: 'select', opcoes: [['', 'Nenhum']].concat(S.pacotes.map((p) => [p.id, p.nome])) },
      { nome: 'pacoteInicio', rotulo: 'Início do pacote (ou do ciclo, se Mensal)', tipo: 'date' },
      { nome: 'valor', rotulo: 'Valor por vídeo, R$ (se for Mensal)', tipo: 'number' },
      { nome: 'diaCobranca', rotulo: 'Dia de cobrança, 1 a 31 (se for Mensal)', tipo: 'number', passo: '1', min: 1 },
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
      if (v.diaCobranca !== null && !(Number.isInteger(v.diaCobranca) && v.diaCobranca >= 1 && v.diaCobranca <= 31)) { toast('Dia de cobrança: um número de 1 a 31.', 'atencao'); return false; }
      if ((p || v.contrato === 'mensal') && !v.pacoteInicio) v.pacoteInicio = hojeISO();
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

/* Recebimento do pacote atual: abate do pendente do ciclo (divide se for parcial) numa transação no banco. */
function formRecebimento(c) {
  const r = recebidoPacote(c);
  if (!r) return;
  const p = mensal(c) ? { nome: 'Mensal por vídeo' } : pacote(c.pacoteId);
  const metade = Math.round(r.y * 50) / 100;
  abrirForm({
    titulo: `Registrar recebimento · ${c.nome}`,
    rotuloSalvar: 'Registrar',
    valores: { valor: r.falta > 0 ? r.falta : null, data: hojeISO(), forma: 'Pix' },
    campos: [
      { secao: `${p.nome}: ${fmtBRL(r.x)} recebidos de ${fmtBRL(r.y)} · falta ${fmtBRL(r.falta)}` },
      { nome: 'valor', rotulo: 'Valor recebido (R$)', tipo: 'number', obrigatorio: true, atalhos: [...(r.y > 0 ? [[`50% (${fmtBRL(metade)})`, metade]] : []), ...(r.falta > 0 ? [[`Tudo que falta (${fmtBRL(r.falta)})`, r.falta]] : [])] },
      { nome: 'data', rotulo: 'Data', tipo: 'date', obrigatorio: true },
      { nome: 'forma', rotulo: 'Forma', placeholder: 'Ex.: Pix' },
    ],
    async aoSalvar(v) {
      if (!(num(v.valor) > 0)) { toast('Informe o valor recebido.', 'atencao'); return false; }
      const { error } = await sb.rpc('registrar_recebimento', { p_cliente: c.id, p_valor: num(v.valor), p_data: v.data || hojeISO(), p_forma: v.forma || '' });
      if (error) { toast(`Não registrou: ${msgErro(error)}`, 'erro'); return false; }
      try { await carregarTudo(); } catch (e) { toast(`Registrado, mas a tela não atualizou: ${msgErro(e)}. Clique em Atualizar.`, 'atencao'); }
      toast(`Recebimento de ${fmtBRL(v.valor)} registrado para ${c.nome}.`);
      return true;
    },
  });
}

/* Pagamento pelo nome do cliente (Financeiro). Quita um lançamento em aberto, inteiro ou em parte
   (RPC receber_lancamento, numa transação), ou registra um recebimento novo. */
function formPagamentoCliente(c) {
  if (!ehDono() || !c) return;
  const pend = S.lancamentos.filter((l) => l.clienteId === c.id && l.status !== 'pago')
    .sort((a, b) => (a.vencimento || '').localeCompare(b.vencimento || ''));
  const primeiro = pend[0];
  const centavos = (v) => Math.round(num(v) * 100);
  const atalhos = (l) => (l && num(l.valor) > 0 ? [[`50% (${fmtBRL(centavos(l.valor) / 200)})`, centavos(l.valor) / 200], [`Tudo (${fmtBRL(l.valor)})`, num(l.valor)]] : []);
  const jobs = S.demandas.filter((d) => d.clienteId === c.id).sort((a, b) => (b.criado || '').localeCompare(a.criado || ''));
  abrirForm({
    titulo: `Registrar pagamento · ${c.nome}`,
    rotuloSalvar: 'Registrar',
    valores: { origem: primeiro ? primeiro.id : '', valor: primeiro ? num(primeiro.valor) : null, data: hojeISO(), forma: 'Pix', descricao: `Pagamento ${c.nome}` },
    campos: [
      { secao: pend.length ? `Em aberto: ${fmtBRL(soma(pend, (l) => l.valor))} em ${pend.length} lançamento(s)` : 'Nada em aberto. O pagamento entra como recebimento novo.' },
      ...(pend.length ? [{ nome: 'origem', rotulo: 'O que foi pago', tipo: 'select', inteiro: true,
        opcoes: [...pend.map((l) => [l.id, `${l.descricao} · ${fmtBRL(l.valor)} · venc. ${fmtData(l.vencimento)}`]), ['', 'Pagamento novo (não está em aberto)']] }] : []),
      { nome: 'valor', rotulo: 'Valor recebido (R$)', tipo: 'number', obrigatorio: true, atalhos: atalhos(primeiro) },
      { nome: 'data', rotulo: 'Data do recebimento', tipo: 'date', obrigatorio: true },
      { nome: 'forma', rotulo: 'Forma', placeholder: 'Ex.: Pix' },
      { detalhes: 'Pagamento novo: descrição e job', aberto: !pend.length, campos: [
        { nome: 'descricao', rotulo: 'Descrição', inteiro: true },
        { nome: 'demandaId', rotulo: 'Job (opcional)', tipo: 'select', inteiro: true, opcoes: [['', 'Nenhum'], ...jobs.map((d) => [d.id, d.titulo])] },
      ] },
    ],
    async aoSalvar(v) {
      const valor = centavos(v.valor) / 100;
      if (!(valor > 0)) { toast('Informe o valor recebido.', 'atencao'); return false; }
      const data = v.data || hojeISO();
      if (v.origem) {
        const l = S.lancamentos.find((x) => x.id === v.origem);
        const { error } = await sb.rpc('receber_lancamento', { p_lanc: v.origem, p_valor: valor, p_data: data, p_forma: v.forma || '' });
        if (error) {
          /* A resposta pode se perder depois do banco gravar (rede caiu). Recarrega e confere
             antes de deixar enviar de novo, senão o parcial entra 2 vezes. */
          try { await carregarTudo(); } catch { toast('Sem conexão. Clique em Atualizar e confira o lançamento antes de registrar de novo.', 'erro'); return true; }
          const agora = S.lancamentos.find((x) => x.id === v.origem);
          if (l && (!agora || agora.status !== l.status || centavos(agora.valor) !== centavos(l.valor))) {
            toast('O pagamento já tinha sido registrado. Confira na tabela.', 'atencao'); return true;
          }
          toast(`Não registrou: ${msgErro(error)}`, 'erro'); return false;
        }
        try { await carregarTudo(); } catch (e) { toast(`Registrado, mas a tela não atualizou: ${msgErro(e)}. Clique em Atualizar.`, 'atencao'); return true; }
        const resto = l ? (centavos(l.valor) - centavos(valor)) / 100 : 0;
        toast(resto > 0 ? `${fmtBRL(valor)} recebido. Falta ${fmtBRL(resto)} de ${l.descricao}.` : `${l ? l.descricao : 'Lançamento'} quitado.`);
        return true;
      }
      /* Job com valor em aberto: o pagamento é desse pendente, não um lançamento a mais (contaria 2 vezes). */
      if (v.demandaId && pend.some((l) => l.demandaId === v.demandaId)) {
        toast('Esse job já tem valor em aberto. Escolha ele em "O que foi pago".', 'atencao');
        return false;
      }
      /* Cliente de pacote: entra no ciclo atual, para contar no "Recebido X de Y" do pacote. */
      const ciclo = !v.demandaId && c.contrato === 'pacote' && ehISO(c.pacoteInicio) ? c.pacoteInicio : null;
      const novo = { id: uid('lc'), clienteId: c.id, demandaId: v.demandaId || '', ciclo, descricao: v.descricao || `Pagamento ${c.nome}`,
        valor, vencimento: data, status: 'pago', pagoEm: data, forma: v.forma || '' };
      if (!(await gravar('lancamentos', novo, null)).ok) return false;
      toast(`${fmtBRL(valor)} de ${c.nome} registrado como recebido.`);
      return true;
    },
  });
  /* Trocar "O que foi pago" atualiza o valor e os atalhos 50% / Tudo. */
  const dlg = $('#dlg-form'), form = $('form', dlg), sel = form.elements.namedItem('origem');
  if (!sel) return;
  sel.addEventListener('change', () => {
    const l = pend.find((x) => x.id === sel.value);
    form.elements.namedItem('valor').value = l ? num(l.valor) : '';
    const barra = form.elements.namedItem('valor').closest('.form-campo').querySelector('.barra-ferramentas');
    if (barra) barra.hidden = !l;
    if (barra && l) {
      const [b50, bTudo] = barra.querySelectorAll('[data-atalho]');
      atalhos(l).forEach(([r, val], i) => { const b = [b50, bTudo][i]; if (b) { b.textContent = r; b.dataset.valor = val; } });
    }
    if (!l) { const d = $('details.mais', dlg); if (d) d.open = true; }
  });
}

/* Fechar mês (mensal): lançamento pendente de N × valor por vídeo, vencimento no dia de cobrança, e ciclo novo. */
function formFecharMes(c) {
  if (!ehDono() || !mensal(c)) return;
  const n = entreguesCiclo(c), dc = dataCobranca(c);
  if (!dc) { toast('Defina o dia de cobrança na ficha do cliente (Editar).', 'atencao'); return; }
  const conta = Math.round(n * num(c.valor) * 100) / 100;
  abrirForm({
    titulo: `Fechar mês · ${c.nome}`,
    rotuloSalvar: 'Fechar mês',
    valores: { valor: conta > 0 ? conta : null },
    campos: [
      { secao: `${nVideos(n)} entregues desde ${fmtData(c.pacoteInicio)} × ${fmtBRL(c.valor)} = ${fmtBRL(conta)} · vence ${fmtData(dc)}` },
      { nome: 'valor', rotulo: 'Valor a cobrar (R$), ajuste se precisar', tipo: 'number', obrigatorio: true, inteiro: true },
      { secao: 'Entra um lançamento pendente no Financeiro e começa um ciclo novo hoje (entregues voltam a 0).' },
    ],
    async aoSalvar(v) {
      if (!(num(v.valor) > 0)) { toast('Informe o valor a cobrar.', 'atencao'); return false; }
      const { error } = await sb.rpc('fechar_mes', { p_cliente: c.id, p_valor: num(v.valor) });
      if (error) { toast(`Não fechou: ${msgErro(error)}`, 'erro'); return false; }
      try { await carregarTudo(); } catch (e) { toast(`Mês fechado, mas a tela não atualizou: ${msgErro(e)}. Clique em Atualizar.`, 'atencao'); }
      toast(`Mês fechado: ${fmtBRL(v.valor)} a receber de ${c.nome} em ${fmtData(dc)}.`);
      return true;
    },
  });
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
      { nome: 'pagoEm', rotulo: 'Data do recebimento', tipo: 'date' },
      { nome: 'forma', rotulo: 'Forma de pagamento', inteiro: true, placeholder: 'Ex.: Pix à vista' },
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

/* ---------- Componentes de visão ---------- */
function cabecalho(titulo, sub, acoes = '') {
  return `<div class="cabecalho"><div><h1>${esc(titulo)}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="barra-ferramentas">${acoes}</div></div>`;
}
function card(rot, valor, sub = '', extra = '', cls = '', clsCard = '') {
  return `<section class="card${clsCard ? ` ${clsCard}` : ''}"><div class="card-rotulo">${rot}</div><div class="card-valor ${cls}">${valor}</div>${sub ? `<div class="card-sub">${sub}</div>` : ''}${extra}</section>`;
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

/* ---------- Visão: Studio (início) ---------- */
function nomePublico() { return (S.config.nomePublico || '').trim() || primeiroNome(); }
function haQuanto(ts) {
  const t = Date.parse(ts || '');
  if (!Number.isFinite(t)) return '';
  const min = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min}\u00a0min`;
  const h = Math.round(min / 60);
  if (h < 48) return `há ${h}\u00a0h`;
  return `há ${Math.round(h / 24)}\u00a0dias`;
}
function seloDisponivel() {
  const disp = S.config.disponivel !== false;
  const vagas = num(S.config.vagasMes);
  const texto = disp ? `Disponível para novos projetos${vagas > 0 ? ` · ${vagas} ${vagas === 1 ? 'vaga' : 'vagas'} no mês` : ''}` : 'Agenda fechada no momento';
  const dentro = `<span class="ponto ${disp ? 'ok' : ''}"></span>${esc(texto)}`;
  return ehDono()
    ? `<button type="button" class="selo${disp ? ' ligado' : ''}" data-acao="editar-disponivel" title="Mudar disponibilidade e vagas">${dentro}</button>`
    : `<span class="selo${disp ? ' ligado' : ''}">${dentro}</span>`;
}
/* Foto de quem está logado (perfis.foto_url). O dono, sem foto própria, usa a da capa da proposta. */
function minhaFoto() { return (EU && EU.fotoUrl) || (ehDono() ? S.config.fotoUrl : '') || ''; }
const urlSegura = (u) => /^https:\/\//i.test(u || '') || /^blob:/i.test(u || '');
function fotoPerfil(cls = '', { url = minhaFoto(), letra = '', selo = true } = {}) {
  const disp = S.config.disponivel !== false;
  /* A inicial fica embaixo; se o link da foto não abrir, a imagem sai e a inicial aparece. */
  const inicial = `<span>${esc((letra || nomePublico()).charAt(0).toUpperCase())}</span>`;
  const dentro = urlSegura(url) ? `${inicial}<img src="${esc(url)}" alt="" onerror="this.remove()">` : inicial;
  return `<span class="avatar ${cls}" aria-hidden="true">${dentro}${selo ? `<i class="${disp ? 'ok' : ''}"></i>` : ''}</span>`;
}
/* Topo: avatar ao lado do nome. */
function pintarUsuario() {
  if (!EU) return;
  $('#usuario-nome').textContent = EU.nome;
  $('#usuario-papel').textContent = EU.papel === 'dono' ? 'Dono' : 'Editor';
  const el = $('#usuario-foto');
  if (el) el.innerHTML = fotoPerfil('avatar-p', { letra: primeiroNome(), selo: false });
}
/* O que fazer agora: o primeiro item que pede ação. O editor só vê o que não envolve dinheiro. */
function proximoPasso() {
  const dono = ehDono();
  if (dono) {
    const vista = S.propostas.filter((p) => p.status === 'visualizada').sort((a, b) => (a.visualizadaEm || '').localeCompare(b.visualizadaEm || ''))[0];
    if (vista) return { texto: `A proposta de ${vista.clienteNome || 'cliente'} foi aberta ${haQuanto(vista.visualizadaEm) || 'recentemente'} e ainda não foi aprovada.`, rotulo: 'Ver proposta', acao: 'abrir-proposta', id: vista.id };
    const aprov = S.propostas.find((p) => p.status === 'aprovada');
    if (aprov) return { texto: `${aprov.clienteNome || 'O cliente'} aprovou a proposta. Quando o Pix cair, marque como paga.`, rotulo: 'Ver proposta', acao: 'abrir-proposta', id: aprov.id };
    const novo = S.pedidos.filter((p) => p.status === 'novo' && !p.propostaId).sort((a, b) => (a.criadoEm || '').localeCompare(b.criadoEm || ''))[0];
    if (novo) return { texto: `O pedido de ${novo.nome} chegou ${haQuanto(novo.criadoEm) || ''} e ainda não tem proposta.`, rotulo: 'Fazer proposta', acao: 'pedido-proposta', id: novo.id };
  }
  const atrasada = S.demandas.filter(demandaAtrasada).sort((a, b) => a.prazo.localeCompare(b.prazo))[0];
  if (atrasada) return { texto: `"${atrasada.titulo}" passou do prazo (${fmtData(atrasada.prazo)}).`, rotulo: 'Abrir demanda', acao: 'editar-demanda', id: atrasada.id };
  const acabando = S.clientes.filter((c) => c.status === 'ativo' && c.contrato === 'pacote' && saldo(c).t > 0 && saldo(c).r <= 2).sort((a, b) => saldo(a).r - saldo(b).r)[0];
  if (acabando) return { texto: `O pacote de ${acabando.nome} está acabando: ${saldo(acabando).r} ${saldo(acabando).r === 1 ? 'vídeo restante' : 'vídeos restantes'}.`, rotulo: 'Ver cliente', acao: 'ver-cliente', id: acabando.id };
  return { texto: 'Tudo em dia. Nenhuma pendência agora.', rotulo: '', acao: '', id: '' };
}
function ferramentaCard(acao, ic, titulo, texto, extra = '') {
  return `<button type="button" class="ferramenta" data-acao="${acao}"><span class="ferramenta-ic">${icone(ic)}</span>
    <span class="ferramenta-tit">${esc(titulo)}</span><span class="ferramenta-txt">${esc(texto)}</span>${extra}</button>`;
}
function vStudio() {
  const h = hojeISO(), fim7 = addDias(h, 7);
  const dono = ehDono();
  const producao = S.demandas.filter((d) => d.etapa !== 'aprovado');
  const emEdicao = S.demandas.filter((d) => d.etapa === 'edicao').length;
  const emRevisao = S.demandas.filter((d) => d.etapa === 'revisao').length;
  const atrasadas = producao.filter(demandaAtrasada);
  const prox7 = producao.filter((d) => ehISO(d.prazo) && d.prazo >= h && d.prazo <= fim7);
  const sem = inicioSemana(h), fimSem = addDias(sem, 6);
  const naSemana = S.demandas.filter((d) => ehISO(d.prazo) && d.prazo >= sem && d.prazo <= fimSem).length;
  const capMeta = num(S.config.metaSemanal);
  const alerta = capMeta > 0 && naSemana > capMeta
    ? `<div class="alerta"><span class="ponto atencao"></span>${naSemana} vídeos com prazo nesta semana, acima da meta de ${capMeta}. <a href="#capacidade">Ver capacidade</a></div>` : '';

  let cards;
  if (dono) {
    const aberto = S.lancamentos.filter((l) => l.status !== 'pago');
    const receber = soma(aberto, (l) => l.valor);
    const atrasadoFin = soma(aberto.filter((l) => statusLanc(l) === 'atrasado'), (l) => l.valor);
    const abertas = S.propostas.filter((p) => ['enviada', 'visualizada', 'aprovada'].includes(p.status));
    /* Faturamento do mês = lançamentos pagos no mês (sem cortesias), contra a meta mensal. */
    const mes = h.slice(0, 7);
    const fat = receitaPaga((l) => mesPagamento(l) === mes && !deCortesia(l.clienteId));
    const meta = num(S.config.metaMensal);
    const pct = meta > 0 ? (fat / meta) * 100 : 0;
    cards = `${card('Faturamento do mês', fmtBRL(fat), `${meta > 0 ? `${decimal.format(pct)}% da meta` : 'Defina uma meta'} · sem cortesias`,
      `${barra(pct)}<label class="meta-linha">Meta <input type="number" min="0" step="100" data-config="metaMensal" value="${esc(meta)}" aria-label="Meta de faturamento mensal"></label>`, '', 'card-faturamento')}
      ${card('A receber', fmtBRL(receber), atrasadoFin > 0 ? `<span class="cor-atrasado">${fmtBRL(atrasadoFin)} em atraso</span>` : `${aberto.length} lançamento(s) em aberto`)}
      ${card('Em edição', emEdicao, `${atrasadas.length ? `<span class="cor-atrasado">${atrasadas.length === 1 ? '1 demanda atrasada' : `${atrasadas.length} demandas atrasadas`}</span>` : 'Nenhuma demanda atrasada'}`)}
      ${card('Revisão do cliente', emRevisao, 'Esperando o ok do cliente')}
      ${card('Propostas abertas', abertas.length, abertas.length ? fmtBRL(soma(abertas, (p) => p.valor)) : 'Nenhuma esperando resposta')}`;
  } else {
    cards = `${card('Em edição', emEdicao, 'Vídeos na sua mesa')}
      ${card('Revisão do cliente', emRevisao, 'Esperando o ok do cliente')}
      ${card('Atrasados', atrasadas.length, atrasadas.length ? 'Prazo vencido e não aprovado' : 'Nenhum prazo vencido', '', atrasadas.length ? 'cor-atrasado' : '')}
      ${card('Prazos em 7 dias', prox7.length, `Até ${fmtData(fim7)}`)}`;
  }
  const novos = S.pedidos.filter((p) => p.status === 'novo').length;
  const ferramentas = dono ? `<section class="secao"><p class="sobretitulo">Ferramentas</p><h2 class="titulo-secao">O que você quer fazer agora?</h2>
    <div class="ferramentas">
      ${ferramentaCard('abrir-calculadora', 'calculadora', 'Calculadora', 'Quanto cobrar por esse job, a partir da sua tabela.', '<span class="ferramenta-mini mono">10 vídeos → Pacote 10</span>')}
      ${ferramentaCard('nova-proposta', 'propostas', 'Nova proposta', 'Conta o job em uma frase, confere e manda o link.', '<span class="ferramenta-mini">Briefing → Confere → Link</span>')}
      ${ferramentaCard('abrir-orcamentos', 'orcamentos', 'Orçamentos', 'Pedidos que chegaram e o que já foi respondido.', `<span class="ferramenta-mini">${novos === 1 ? '1 pedido novo' : `${novos} pedidos novos`}</span>`)}
    </div></section>` : '';
  const passo = proximoPasso();
  const hojeItens = itensAgenda(h, h);
  const atrasadosItens = itensAgenda('0000-01-01', addDias(h, -1)).filter((i) => i.estado === 'atrasado');
  const semanaItens = fimSem > h ? itensAgenda(addDias(h, 1), fimSem).filter((i) => !i.feito) : [];
  return `<section class="studio-topo">
    <div class="studio-quem"><button type="button" class="avatar-botao" data-acao="sua-foto" title="Trocar sua foto" aria-label="Trocar sua foto">${fotoPerfil('', { letra: dono ? nomePublico() : primeiroNome() })}</button>
      <div><p class="studio-ola">${saudacao()}</p><h1 class="studio-nome">${esc(dono ? nomePublico() : primeiroNome())}</h1></div>
    </div>
    <div class="studio-linha">${seloDisponivel()}
      <span class="studio-data">${esc(new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date()))}</span>
      <button type="button" class="btn btn-sec btn-mini" data-acao="nova-demanda">Nova demanda <kbd>N</kbd></button>
    </div>
  </section>
  ${alerta}
  <div class="grade-cards ${dono ? 'grade-5' : 'grade-4'}">${cards}</div>
  ${ferramentas}
  <section class="proximo-passo secao" aria-label="Próximo passo">
    <div><p class="sobretitulo">Próximo passo</p><p class="proximo-texto">${esc(passo.texto)}</p></div>
    ${passo.acao ? `<button type="button" class="btn btn-pri" data-acao="${passo.acao}" data-id="${esc(passo.id)}">${esc(passo.rotulo)} →</button>` : ''}
  </section>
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
    return `<li><button type="button" class="cliente-item" data-acao="ver-cliente" data-id="${esc(c.id)}" aria-current="${c.id === UI.clienteSel}">
      <span class="linha"><span class="nome nome-cliente">${esc(c.nome)}</span>${tagStatusCliente(c.status)}</span>
      <span class="linha texto-sec" style="font-size:12px;margin-top:2px"><span>${esc(c.instagram || c.nicho || '')}</span><span class="contrato-mini${porJob(c) ? ' job' : ''}">${esc(contratoTexto(c))}</span></span>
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
  const jobs = dem.filter(ehJob);
  const jobsLanc = jobs.flatMap((d) => lancDoJob(d.id));
  const blocoContrato = porJob(c)
    ? `<div class="ficha-bloco"><h3>Contrato</h3>
        <dl class="dados">
          <dt>Contrato</dt><dd><strong>Por job</strong> <span class="texto-sec">· cada job é cobrado à parte, sem saldo de vídeos</span></dd>
          <dt>Jobs</dt><dd class="mono">${jobs.length} ${jobs.length === 1 ? 'job' : 'jobs'} · ${jobs.filter((d) => d.etapa !== 'aprovado').length} em aberto</dd>
          ${dono ? `<dt>A receber de jobs</dt><dd class="mono">${fmtBRL(soma(jobsLanc.filter((l) => l.status !== 'pago'), (l) => l.valor))}</dd>` : ''}
        </dl>
      </div>`
    : mensal(c)
    ? `<div class="ficha-bloco"><h3>Contrato</h3>
        <dl class="dados">
          <dt>Contrato</dt><dd><strong>Mensal por vídeo</strong> <span class="texto-sec">· cobra os vídeos entregues no mês, sem saldo de pacote</span></dd>
          ${linhasMensal(c)}
          ${dono ? linhaRecebido(c, true) : ''}
          ${dono ? `<dt>Dia de cobrança</dt><dd class="mono">${dataCobranca(c) ? `todo dia ${num(c.diaCobranca)} · próxima ${fmtData(dataCobranca(c))}` : '<span class="cor-atencao">não definido</span>'}</dd>` : ''}
          ${jobs.length ? `<dt>Jobs avulsos</dt><dd class="mono">${jobs.length} ${jobs.length === 1 ? 'job' : 'jobs'} à parte (não entram no mês)</dd>` : ''}
        </dl>
      </div>`
    : `<div class="ficha-bloco"><h3>Contrato</h3>
        <dl class="dados">
          <dt>Contrato</dt><dd><strong>${p ? `Pacote · ${esc(p.nome)}` : 'Pacote'}</strong>${p ? '' : ' <span class="texto-sec">· nenhum pacote escolhido</span>'}</dd>
          <dt>Saldo</dt><dd><span class="mono">${s.u} usados de ${s.t}</span> · <span class="${clsSaldo ? `cor-${clsSaldo}` : 'texto-sec'}">${s.r} ${s.r === 1 ? 'restante' : 'restantes'}</span>${barra(pctSaldo, clsSaldo)}</dd>
          ${dono && p ? `<dt>Valor do pacote</dt><dd class="mono">${fmtBRL(p.valor)}</dd>` : ''}
          ${dono ? linhaRecebido(c, true) : ''}
          <dt>Início do pacote</dt><dd class="mono">${fmtData(c.pacoteInicio)}</dd>
          <dt>Validade</dt><dd class="mono ${venc && venc < hojeISO() ? 'cor-atrasado' : ''}">${venc ? `até ${fmtData(venc)}` : '—'}</dd>
          ${jobs.length ? `<dt>Jobs avulsos</dt><dd class="mono">${jobs.length} ${jobs.length === 1 ? 'job' : 'jobs'} à parte (não baixam o saldo)</dd>` : ''}
        </dl>
      </div>`;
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
      <div class="barra-ferramentas">${tagContrato(c)}${tagStatusCliente(c.status)}
        ${dono ? `<button type="button" class="btn btn-sec btn-mini" data-acao="novo-job" data-cliente="${esc(c.id)}">Novo job avulso</button>
        ${mensal(c) ? `<button type="button" class="btn btn-sec btn-mini" data-acao="fechar-mes" data-id="${esc(c.id)}">Fechar mês</button>` : ''}
        ${porJob(c) || mensal(c) ? '' : `<button type="button" class="btn btn-sec btn-mini" data-acao="renovar-pacote" data-id="${esc(c.id)}">Renovar pacote</button>`}
        <button type="button" class="btn btn-sec btn-mini" data-acao="editar-cliente" data-id="${esc(c.id)}">Editar</button>` : ''}
      </div>
    </div>
    <div class="ficha-grade">
      ${blocoContrato}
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
      <div class="secao-cab"><h2>Demandas</h2><div class="barra-ferramentas">
        ${dono ? `<button type="button" class="btn btn-sec btn-mini" data-acao="novo-job" data-cliente="${esc(c.id)}">Novo job avulso</button>` : ''}
        <button type="button" class="btn btn-sec btn-mini" data-acao="nova-demanda" data-cliente="${esc(c.id)}">Nova demanda</button></div></div>
      <ul class="lista">${dem.map((d) => `<li><button type="button" class="linha-item" data-acao="editar-demanda" data-id="${esc(d.id)}">
        <span class="mono ${demandaAtrasada(d) ? 'cor-atrasado' : 'texto-sec'}">${fmtData(d.prazo)}</span>
        <span class="titulo">${esc(d.titulo)} ${tagTipo(d.tipo)}${tagAvulso(d)}${dono && ehJob(d) && d.valor ? ` <span class="mono texto-sec">${fmtBRL(d.valor)}</span>` : ''}</span><span class="tag ${d.etapa === 'aprovado' ? 'ok' : ''}">${esc(rotulo(ETAPAS, d.etapa))}</span></button></li>`).join('') || '<li class="vazio">Sem demandas.</li>'}</ul>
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
    <div class="etiquetas">${tagTipo(d.tipo)}${tagAvulso(d)}</div>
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
    const cols = dono ? 9 : 8;
    return `${topo}<div class="tabela-envolve"><table>
      <thead><tr><th>Título</th><th>Tipo</th><th>Cliente</th><th>Etapa</th><th>Prazo</th><th class="num">Rodada</th>${dono ? '<th class="num">Valor</th>' : ''}<th class="num">Horas</th><th>Prioridade</th></tr></thead>
      <tbody>${ord.map((d) => `<tr class="clicavel${pendentes.has(`demandas:${d.id}`) ? ' nao-salvo' : ''}" data-acao="editar-demanda" data-id="${esc(d.id)}">
        <td>${esc(d.titulo)}</td><td>${tagTipo(d.tipo)}${tagAvulso(d)}</td><td>${nomeClienteHTML(d.clienteId)}</td>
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

/* ---------- Visão: Pacotes (pacotes ativos + jobs avulsos) ---------- */
function vPacotes() {
  const dono = ehDono();
  const linhas = S.pacotes.map((p) => {
    const usando = S.clientes.filter((c) => c.pacoteId === p.id && c.contrato === 'pacote').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const porVideo = num(p.videos) > 0 ? fmtBRL(num(p.valor) / num(p.videos)) : '—';
    const inp = (campo, tipo = 'number', cls = 'campo-num') => (dono
      ? `<input class="campo-inline ${cls}" type="${tipo}" ${tipo === 'number' ? 'min="0" step="any"' : ''} value="${esc(p[campo])}" data-pacote="${esc(p.id)}" data-campo="${campo}" aria-label="${campo} de ${esc(p.nome)}">`
      : `<span class="${tipo === 'number' ? 'mono' : ''}">${esc(p[campo])}</span>`);
    const quem = usando.length
      ? usando.map((c) => { const sc = saldo(c); return `<a href="#clientes" class="nome-cliente" data-acao="ver-cliente" data-id="${esc(c.id)}">${esc(c.nome)}</a> <span class="mono texto-sec">${sc.u}/${sc.t}</span>`; }).join('<br>')
      : '<span class="texto-sec">—</span>';
    return `<tr><td>${inp('nome', 'text', '')}</td><td class="num">${inp('videos')}</td>
      ${dono ? `<td class="num">${inp('valor')}</td><td class="num mono texto-sec">${porVideo}</td>` : ''}<td class="num">${inp('rodadas')}</td><td class="num">${inp('validade')}</td>
      <td class="clientes-do-pacote">${quem}</td>
      ${dono ? `<td><div class="acoes"><button type="button" class="btn btn-perigo btn-mini" data-acao="excluir-pacote" data-id="${esc(p.id)}">Excluir</button></div></td>` : ''}</tr>`;
  }).join('');
  const cab = dono
    ? '<th>Nome</th><th class="num">Vídeos</th><th class="num">Valor (R$)</th><th class="num">Por vídeo</th><th class="num">Rodadas de revisão</th><th class="num">Validade (dias)</th><th>Clientes (usados/total)</th><th></th>'
    : '<th>Nome</th><th class="num">Vídeos</th><th class="num">Rodadas de revisão</th><th class="num">Validade (dias)</th><th>Clientes (usados/total)</th>';
  const acoes = dono ? '<button type="button" class="btn btn-sec" data-acao="novo-pacote">Novo pacote</button><button type="button" class="btn btn-pri" data-acao="novo-job">Novo job avulso</button>' : '';
  return `${cabecalho('Pacotes', dono ? 'Pacotes de vídeos e jobs cobrados à parte (VSL, criativo, corte…).' : 'Somente leitura.', acoes)}
  <section class="secao" aria-labelledby="tit-pacotes-ativos">
    <div class="secao-cab"><h2 id="tit-pacotes-ativos">Pacotes ativos</h2><span class="texto-sec" style="font-size:12px">${dono ? 'Edite direto na tabela. Salva sozinho.' : ''}</span></div>
    <div class="tabela-envolve"><table>
      <thead><tr>${cab}</tr></thead>
      <tbody>${linhas || `<tr><td colspan="${dono ? 8 : 5}" class="vazio">Nenhum pacote.</td></tr>`}</tbody></table></div>
    <p class="texto-sec" style="margin-top:10px;font-size:12px">O limite de rodadas vira o padrão das novas demandas do cliente. A validade conta a partir do início do pacote, na ficha do cliente.</p>
  </section>
  ${dono ? secaoJobsAvulsos() : ''}`;
}
/* Jobs avulsos (só dono: tem valor). Demanda marcada avulsa ou de cliente "Por job".
   Cortesia sem valor fica de fora. O "a receber" vem do lançamento ligado ao job (conta 1 vez). */
function secaoJobsAvulsos() {
  const jobs = S.demandas.filter((d) => ehJob(d) && (!deCortesia(d.clienteId) || num(d.valor) > 0 || lancDoJob(d.id).length));
  const info = jobs.map((d) => {
    const ls = lancDoJob(d.id);
    const pend = ls.filter((l) => l.status !== 'pago').sort((a, b) => (a.vencimento || '').localeCompare(b.vencimento || ''))[0];
    const pago = ls.filter((l) => l.status === 'pago').sort((a, b) => (b.pagoEm || '').localeCompare(a.pagoEm || ''))[0];
    const ordem = pend ? (statusLanc(pend) === 'atrasado' ? 0 : 1) : !pago && num(d.valor) > 0 ? 2 : !pago ? 3 : 4;
    return { d, pend, pago, ordem };
  }).sort((a, b) => a.ordem - b.ordem || (a.d.prazo || '9999').localeCompare(b.d.prazo || '9999'));
  const todosLanc = jobs.flatMap((d) => lancDoJob(d.id));
  const aReceber = soma(todosLanc.filter((l) => l.status !== 'pago'), (l) => l.valor);
  const recebido = soma(todosLanc.filter((l) => l.status === 'pago'), (l) => l.valor);
  const semLanc = info.filter((x) => !x.pend && !x.pago && num(x.d.valor) > 0).length;
  const pagamento = ({ d, pend, pago }) => {
    if (pend) return `${tagStatusLanc(pend)} <span class="mono texto-sec">venc. ${fmtDataCurta(pend.vencimento)}</span>`;
    if (pago) return `<span class="tag ok">Recebido</span> <span class="mono texto-sec">${fmtDataCurta(pago.pagoEm || pago.vencimento)}</span>`;
    return num(d.valor) > 0 ? '<span class="tag atencao">Sem lançamento</span>' : '<span class="texto-sec">Sem valor</span>';
  };
  const acao = ({ d, pend }) => {
    if (pend) return `<button type="button" class="btn btn-sec btn-mini" data-acao="marcar-pago" data-id="${esc(pend.id)}">Marcar recebido</button>`;
    if (!lancDoJob(d.id).length && num(d.valor) > 0) return `<button type="button" class="btn btn-sec btn-mini" data-acao="lancar-job" data-id="${esc(d.id)}">Lançar a receber</button>`;
    if (!num(d.valor)) return `<button type="button" class="btn btn-fantasma btn-mini" data-acao="editar-demanda" data-id="${esc(d.id)}">Definir valor</button>`;
    return '';
  };
  return `<section class="secao jobs-avulsos" aria-labelledby="tit-jobs">
    <div class="secao-cab"><h2 id="tit-jobs">Jobs avulsos</h2><span class="texto-sec" style="font-size:12px">VSL, criativo ou qualquer job cobrado à parte. Não baixa saldo de pacote.</span></div>
    <div class="grade-cards">
      ${card('A receber de jobs', fmtBRL(aReceber), `${todosLanc.filter((l) => l.status !== 'pago').length} lançamento(s) pendente(s)`)}
      ${card('Recebido de jobs', fmtBRL(recebido), 'Lançamentos de job já recebidos')}
      ${card('Jobs sem lançamento', semLanc, semLanc ? 'Têm valor, mas ainda não estão no Financeiro' : 'Todos os jobs com valor estão no Financeiro', '', semLanc ? 'cor-atencao' : '')}
    </div>
    <div class="tabela-envolve" style="margin-top:12px"><table>
      <thead><tr><th>Cliente</th><th>Tipo</th><th>Job</th><th class="num">Valor</th><th>Etapa</th><th>Recebimento</th><th></th></tr></thead>
      <tbody>${info.map((x) => `<tr class="clicavel" data-acao="editar-demanda" data-id="${esc(x.d.id)}">
        <td>${nomeClienteHTML(x.d.clienteId)}</td><td>${tagTipo(x.d.tipo)}</td><td>${esc(x.d.titulo)}</td>
        <td class="num mono">${num(x.d.valor) > 0 ? fmtBRL(x.d.valor) : '—'}</td>
        <td><span class="tag ${x.d.etapa === 'aprovado' ? 'ok' : ''}">${esc(rotulo(ETAPAS, x.d.etapa))}</span></td>
        <td>${pagamento(x)}</td><td><div class="acoes">${acao(x)}</div></td></tr>`).join('')
        || '<tr><td colspan="7" class="vazio">Nenhum job avulso. Use "Novo job avulso" para lançar uma VSL ou outro job cobrado à parte.</td></tr>'}</tbody></table></div>
  </section>`;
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
    /* A receber = lançamentos pendentes. Vídeos: prontos no mês selecionado e ainda em edição. */
    const ar = soma(S.lancamentos.filter((l) => l.clienteId === c.id && l.status !== 'pago'), (l) => l.valor);
    const atrasado = S.lancamentos.some((l) => l.clienteId === c.id && statusLanc(l) === 'atrasado');
    const prontos = S.demandas.filter((d) => d.clienteId === c.id && d.etapa === 'aprovado' && mesDe(d.aprovadoEm) === mes).length;
    const emEdicao = S.demandas.filter((d) => d.clienteId === c.id && d.etapa !== 'aprovado').length;
    return { c, rm, rt, h, vh: h > 0 ? rt / h : null, ar, atrasado, prontos, emEdicao };
  }).sort((a, b) => b.ar - a.ar || b.rt - a.rt);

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
    ${card('Atrasado (todos os meses)', fmtBRL(atrasadoTotal), 'Vencido e não recebido', '', atrasadoTotal > 0 ? 'cor-atrasado' : '')}
    ${card('Ticket médio do mês', fmtBRL(ticket), 'Recebido ÷ pagamentos')}
  </div>
  <section class="secao"><h2 style="margin-bottom:12px">A receber e receita por cliente</h2>
      <div class="tabela-envolve"><table><thead><tr><th>Cliente</th><th class="num">A receber</th><th>Vídeos no mês</th><th class="num">No mês</th><th class="num">Total</th><th class="num">Horas</th><th class="num">Valor/hora real</th></tr></thead>
      <tbody>${porCliente.map((x) => `<tr><td><a href="#financeiro" class="nome-cliente link-pagamento" data-acao="pagamento-cliente" data-id="${esc(x.c.id)}" title="Registrar pagamento de ${esc(x.c.nome)}">${esc(x.c.nome)}</a><div class="texto-sec" style="font-size:12px">${esc(contratoTexto(x.c))}</div></td>
        <td class="num mono">${x.ar > 0 ? `<a href="#financeiro" class="link-pagamento${x.atrasado ? ' cor-atrasado' : ''}" data-acao="pagamento-cliente" data-id="${esc(x.c.id)}" title="${x.atrasado ? 'Tem valor atrasado. ' : ''}Registrar pagamento">${fmtBRL(x.ar)}</a>` : '<span class="texto-sec">—</span>'}</td>
        <td>${x.prontos || x.emEdicao ? `${x.prontos} pronto${x.prontos === 1 ? '' : 's'} · ${x.emEdicao} em edição` : '<span class="texto-sec">—</span>'}</td><td class="num mono">${fmtBRL(x.rm)}</td><td class="num mono">${fmtBRL(x.rt)}</td><td class="num mono">${decimal.format(x.h)}</td><td class="num mono destaque">${x.vh === null ? '—' : fmtBRL(x.vh)}</td></tr>`).join('')
        || '<tr><td colspan="7" class="vazio">Sem clientes.</td></tr>'}</tbody></table></div>
      <p class="texto-sec" style="font-size:12px;margin-top:8px">A receber = lançamentos pendentes do cliente. Vídeos: aprovados no mês e ainda em edição (todas as etapas antes de Aprovado). Clique no nome do cliente para registrar um pagamento. Valor/hora real = total recebido do cliente ÷ horas lançadas nas demandas dele.</p>
  </section>
  <section class="card secao"><div class="secao-cab"><h2>Receita dos últimos 6 meses</h2><span class="texto-sec" style="font-size:12px">por data de recebimento</span></div><div style="max-width:640px">${graficoBarras(seis)}</div></section>
  <section class="secao">
    <div class="secao-cab"><h2>Lançamentos</h2>
      <select class="campo-inline" data-ui="finFiltro" aria-label="Filtrar lançamentos">
        ${[['mes', 'Do mês selecionado'], ['aberto', 'Em aberto (todos)'], ['todos', 'Todos']].map(([k, r]) => `<option value="${k}"${UI.finFiltro === k ? ' selected' : ''}>${r}</option>`).join('')}
      </select></div>
    <div class="tabela-envolve"><table><thead><tr><th>Vencimento</th><th>Descrição</th><th>Cliente</th><th class="num">Valor</th><th>Status</th><th>Recebido em</th><th></th></tr></thead>
    <tbody>${lanc.map((l) => `<tr class="clicavel" data-acao="editar-lancamento" data-id="${esc(l.id)}">
      <td class="mono">${fmtData(l.vencimento)}</td><td>${esc(l.descricao)}${l.demandaId ? ' <span class="tag tag-avulso">Job</span>' : ''}</td><td>${nomeClienteHTML(l.clienteId)}</td>
      <td class="num mono">${fmtBRL(l.valor)}</td><td>${tagStatusLanc(l)}</td><td class="mono texto-sec">${fmtData(l.pagoEm)}</td>
      <td><div class="acoes">${l.status !== 'pago' ? `<button type="button" class="btn btn-sec btn-mini" data-acao="marcar-pago" data-id="${esc(l.id)}">Marcar recebido</button>` : ''}</div></td></tr>`).join('')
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

/* ======================================================================
   Venda: briefing → calculadora → proposta → link → pago (só dono)
   ====================================================================== */

/* ---------- Texto livre → dados (regra, sem IA). Sempre passa pela tela "Confere". ---------- */
const NUM_PALAVRA = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, 'três': 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10,
  onze: 11, doze: 12, quinze: 15, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50,
};
const RE_NUM = '(\\d{1,4}|um|uma|dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|quinze|vinte|trinta|quarenta|cinquenta)';
const RE_ENTREGA = '(reels?|v[ií]deos?|edi[cç](?:[aã]o|[oõ]es)|cortes?|shorts?|stories|tiktoks?|vsls?|an[uú]ncios?|criativos?|motions?|vinhetas?|epis[oó]dios?|podcasts?)';
function numDe(t) { const k = String(t || '').toLowerCase(); return /^\d+$/.test(k) ? Number(k) : (NUM_PALAVRA[k] ?? NUM_PALAVRA[k.replace('e', 'ê')] ?? null); }
/* "1.400", "1400", "1.400,50", "800,00", "1,4 mil", "2k" → número. */
function valorBR(txt, mil) {
  let t = String(txt).trim();
  if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else if (mil && /,\d$/.test(t)) t = t.replace(',', '.');
  else t = t.replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  if (!Number.isFinite(n)) return null;
  return mil ? Math.round(n * 1000) : n;
}
const ROTULO_ENTREGA = (palavra, qtd) => {
  const p = palavra.toLowerCase();
  if (/^reel/.test(p)) return qtd === 1 ? 'Reel editado' : 'Reels editados';
  if (/^v[ií]deo/.test(p)) return qtd === 1 ? 'vídeo editado' : 'vídeos editados';
  if (/^edi/.test(p)) return qtd === 1 ? 'edição de vídeo' : 'edições de vídeo';
  if (/^corte/.test(p)) return qtd === 1 ? 'corte' : 'cortes';
  if (/^vsl/.test(p)) return qtd === 1 ? 'VSL editada' : 'VSLs editadas';
  if (/^an[uú]ncio|^criativo/.test(p)) return qtd === 1 ? 'criativo para anúncio' : 'criativos para anúncio';
  if (/^epis|^podcast/.test(p)) return qtd === 1 ? 'episódio editado' : 'episódios editados';
  return p;
};
function lerBriefing(texto) {
  const t = String(texto || '').replace(/\s+/g, ' ').trim();
  const r = { cliente: '', qtd: null, entrega: '', valor: null, prazoDias: null, cidade: '', rodadas: null, complexidade: '', urgente: null, achou: [] };
  if (!t) return r;
  let m = t.match(new RegExp(`${RE_NUM}\\s+(?:[\\wÀ-ú]+\\s+){0,2}?${RE_ENTREGA}\\b`, 'i'));
  if (m) { r.qtd = numDe(m[1]); r.entrega = ROTULO_ENTREGA(m[2], r.qtd); }
  if (!r.qtd) { m = t.match(new RegExp(`pacote\\s+(?:de\\s+)?${RE_NUM}`, 'i')); if (m) { r.qtd = numDe(m[1]); r.entrega = 'vídeos editados'; } }
  if (!r.entrega) { m = t.match(new RegExp(`\\b${RE_ENTREGA}\\b`, 'i')); if (m) { r.entrega = ROTULO_ENTREGA(m[1], 1); r.qtd = r.qtd || 1; } }
  m = t.match(/R\$\s*([\d.]+(?:,\d{1,2})?)\s*(mil\b|k\b)?/i) || t.match(/\b([\d.]+(?:,\d{1,2})?)\s*(mil(?:\s+reais)?\b|k\b|reais|conto)/i);
  if (m) r.valor = valorBR(m[1], /mil|k/i.test(m[2] || ''));
  m = t.match(new RegExp(`${RE_NUM}\\s+(dias?|semanas?|m[eê]s(?:es)?)(\\s+[uú]teis)?`, 'i'));
  if (m) { const n = numDe(m[1]); r.prazoDias = /semana/i.test(m[2]) ? n * 7 : /m[eê]s/i.test(m[2]) ? n * 30 : n; }
  m = t.match(new RegExp(`${RE_NUM}\\s+(?:rodadas?|revis[oõ]es|revis[aã]o|ajustes?)`, 'i'));
  if (m) r.rodadas = numDe(m[1]);
  m = t.match(/\b(?:em|de)\s+((?:S[ãa]o|Santa|Santo|Rio|Belo|Porto|Campo|Feira|Juiz|Ribeir[ãa]o|Vit[óo]ria)\s+(?:d[aeo]s?\s+)?[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-zà-ú]+|[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-zà-ú]{2,})\b/);
  if (m && !/^(Reels?|Pacote|Instagram|Tik|Youtube|YouTube|Janeiro|Fevereiro|Março|Abril|Maio|Junho|Julho|Agosto|Setembro|Outubro|Novembro|Dezembro)$/i.test(m[1])) r.cidade = m[1];
  m = t.match(/cidade\s*:\s*([^,.;\n]+)/i); if (m) r.cidade = m[1].trim();
  const tc = t.replace(/\b(Dra?|Sra?|Prof|Profa)\./g, '$1'); // "Dr. Paulo" não corta no ponto
  m = tc.match(/cliente\s*:\s*([^,.;\n]+)/i)
    || tc.match(/\b(?:pra|para|pro|pros|pras)\s+(?:(?:uma|um|os|as|o|a|meus|minhas|meu|minha|nossa|nosso)\s+)?((?![\d]|R\$)[^,.;!?\n]{3,60}?)(?=\s+(?:em|de|com|no|na|que|pra|para|até|ate|por)\s|[,.;!?\n]|$)/i);
  if (m) {
    const c = m[1].trim();
    if (!new RegExp(`^${RE_NUM}\\b|^(?:ontem|amanh[ãa]|hoje|semana|m[eê]s|janeiro|dezembro)`, 'i').test(c)) r.cliente = c;
  }
  if (/\b(simples|b[áa]sic[oa]|corte seco|s[oó] cortar)\b/i.test(t)) r.complexidade = 'simples';
  else if (/\b(motion|anima[cç][ãa]o|3d|vfx|efeitos? pesad|complex[oa]|cinematogr)/i.test(t)) r.complexidade = 'alta';
  else if (/\b(legenda|lettering|trilha|zoom|din[âa]mic)/i.test(t)) r.complexidade = 'media';
  if (/\b(urgente|urg[êe]ncia|pra ontem|correria|o quanto antes|amanh[ãa])\b/i.test(t)) r.urgente = true;
  for (const k of ['cliente', 'qtd', 'valor', 'prazoDias', 'cidade', 'rodadas', 'complexidade']) if (r[k] !== null && r[k] !== '') r.achou.push(k);
  if (r.urgente) r.achou.push('urgente');
  return r;
}

/* ---------- Tabela de preço ---------- */
function tabelaPreco() {
  const comValor = S.pacotes.filter((p) => num(p.videos) > 0 && num(p.valor) > 0).map((p) => ({ id: p.id, nome: p.nome, videos: num(p.videos), valor: num(p.valor), rodadas: num(p.rodadas) }));
  const base = comValor.length ? comValor : TABELA_PADRAO.map((p) => Object.assign({ id: '', rodadas: 2 }, p));
  const avulso = base.filter((p) => p.videos === 1).sort((a, b) => a.valor - b.valor)[0] || { nome: 'Avulso', videos: 1, valor: 100, rodadas: 2, id: '' };
  const pacotes = base.filter((p) => p.videos > 1).sort((a, b) => a.videos - b.videos);
  return { avulso, pacotes, padrao: !comValor.length };
}
function fatorComplexidade(nivel) {
  const cfg = Object.assign({}, COMPLEX_PADRAO, S.config.complexidade || {});
  const f = Number(cfg[nivel]);
  return Number.isFinite(f) && f > 0 ? f : 1;
}
/* Três opções a partir da tabela: avulso, pacote que cobre, pacote + extras. */
function calcularOpcoes({ qtd, complexidade, urgente, rodadas }) {
  const n = Math.max(1, Math.round(num(qtd)) || 1);
  const { avulso, pacotes } = tabelaPreco();
  const fc = fatorComplexidade(complexidade || 'simples');
  const urg = urgente ? num(S.config.urgenciaPct) / 100 : 0;
  const extraRod = num(S.config.extraRodada);
  const ajusta = (base, rodIncl, videos) => {
    const comp = base * fc;
    const comUrg = comp * (1 + urg);
    const rodExtras = Math.max(0, num(rodadas) - rodIncl);
    const custoRod = rodExtras * extraRod * videos;
    return { total: Math.round(comUrg + custoRod), base, comp: Math.round(comp - base), urg: Math.round(comp * urg), rodExtras, custoRod: Math.round(custoRod) };
  };
  const ops = [];
  ops.push(Object.assign({ chave: 'avulso', titulo: 'Avulso', qtd: n, pacoteId: avulso.id, desc: `${n} × ${fmtBRL(avulso.valor)} por vídeo` }, ajusta(avulso.valor * n, avulso.rodadas, n)));
  const cobre = pacotes.find((p) => p.videos >= n);
  if (cobre) {
    ops.push(Object.assign({ chave: 'pacote', titulo: cobre.nome, qtd: cobre.videos, pacoteId: cobre.id, desc: cobre.videos > n ? `Cobre os ${n} e sobram ${cobre.videos - n} vídeo(s)` : `Cobre os ${n} vídeos certinho` }, ajusta(cobre.valor, cobre.rodadas, cobre.videos)));
  } else if (pacotes.length) {
    const maior = pacotes[pacotes.length - 1];
    const vezes = Math.ceil(n / maior.videos);
    ops.push(Object.assign({ chave: 'pacote', titulo: `${vezes} × ${maior.nome}`, qtd: vezes * maior.videos, pacoteId: maior.id, desc: `${vezes * maior.videos} vídeos no total` }, ajusta(maior.valor * vezes, maior.rodadas, vezes * maior.videos)));
  } else ops.push({ chave: 'pacote', titulo: 'Pacote', indisponivel: 'Cadastre pacotes na tela Pacotes.' });
  const abaixo = pacotes.filter((p) => p.videos < n).pop();
  if (abaixo) {
    const extras = n - abaixo.videos;
    ops.push(Object.assign({ chave: 'extras', titulo: `${abaixo.nome} + ${extras} avulso(s)`, qtd: n, pacoteId: abaixo.id, desc: `${abaixo.videos} no pacote + ${extras} × ${fmtBRL(avulso.valor)}` }, ajusta(abaixo.valor + extras * avulso.valor, abaixo.rodadas, n)));
  } else {
    ops.push({ chave: 'extras', titulo: 'Pacote + extras', indisponivel: n <= 1 ? 'Para 1 vídeo, o avulso já é a opção.' : `Não há pacote menor que ${n} vídeos: use o avulso ou o pacote que cobre.` });
  }
  return ops;
}

/* ---------- Calculadora ---------- */
function novaCalc(texto = '', extra = {}) {
  const lido = lerBriefing(texto);
  return Object.assign({
    texto, lido, calculado: !!texto,
    qtd: lido.qtd, complexidade: lido.complexidade || '', urgente: lido.urgente ? 'sim' : '', rodadas: lido.rodadas,
    prazoDias: lido.prazoDias, pedidoId: '', clienteNome: '',
  }, extra);
}
function vCalculadora() {
  const c = UI.calc || (UI.calc = novaCalc());
  const tab = tabelaPreco();
  /* "faltou" só enquanto a pergunta não foi respondida. */
  const vazio = { qtd: !num(c.qtd), complexidade: !c.complexidade, urgente: !c.urgente, rodadas: c.rodadas === null || c.rodadas === undefined || c.rodadas === '' };
  const faltou = (k) => (vazio[k] ? '<span class="tag atencao">faltou</span>' : '');
  const perguntas = `<div class="chips-perguntas">
    <label class="chip-pergunta">${faltou('qtd')}Quantos vídeos? <input type="number" min="1" step="1" data-calc="qtd" value="${esc(c.qtd ?? '')}" placeholder="ex.: 10" aria-label="Quantidade de vídeos"></label>
    <label class="chip-pergunta">${faltou('complexidade')}Complexidade <select data-calc="complexidade" aria-label="Complexidade">
      ${[['', 'Escolha'], ...COMPLEXIDADES].map(([k, r]) => `<option value="${k}"${k === c.complexidade ? ' selected' : ''}>${r}</option>`).join('')}</select></label>
    <label class="chip-pergunta">${faltou('urgente')}Urgente? <select data-calc="urgente" aria-label="Urgência">
      ${[['', 'Escolha'], ['nao', 'Não'], ['sim', 'Sim']].map(([k, r]) => `<option value="${k}"${k === c.urgente ? ' selected' : ''}>${r}</option>`).join('')}</select></label>
    <label class="chip-pergunta">${faltou('rodadas')}Rodadas de revisão <input type="number" min="0" step="1" data-calc="rodadas" value="${esc(c.rodadas ?? '')}" placeholder="2" aria-label="Rodadas de revisão"></label>
  </div>`;
  let resultado = '';
  if (c.calculado) {
    if (!num(c.qtd)) resultado = '<div class="alerta">Diga quantos vídeos são para ver as opções.</div>';
    else {
      const ops = calcularOpcoes({ qtd: c.qtd, complexidade: c.complexidade, urgente: c.urgente === 'sim', rodadas: c.rodadas ?? 2 });
      const avisoUrg = c.urgente === 'sim' && !num(S.config.urgenciaPct) ? '<p class="texto-sec nota">A taxa de urgência está em 0%. Ajuste em Configurações.</p>' : '';
      const avisoRod = ops.some((o) => o.rodExtras > 0) && !num(S.config.extraRodada) ? '<p class="texto-sec nota">Rodada extra está em R$ 0. Ajuste em Configurações.</p>' : '';
      resultado = `<div class="opcoes">${ops.map((o, i) => (o.indisponivel
        ? `<section class="opcao inativa"><p class="sobretitulo">${esc(o.titulo)}</p><p class="texto-sec">${esc(o.indisponivel)}</p></section>`
        : `<section class="opcao${i === 1 ? ' destaque-opcao' : ''}">
            <p class="sobretitulo">${['Avulso', 'Pacote que cobre', 'Pacote + extras'][i]}</p>
            <h3 class="opcao-tit">${esc(o.titulo)}</h3>
            <p class="opcao-valor mono" data-valor="${o.total}">${fmtBRL(o.total)}</p>
            <p class="texto-sec">${esc(o.desc)}</p>
            <ul class="opcao-conta">
              <li><span>Tabela</span><span class="mono">${fmtBRL(o.base)}</span></li>
              ${o.comp ? `<li><span>Complexidade (${esc(rotulo(COMPLEXIDADES, c.complexidade))})</span><span class="mono">+ ${fmtBRL(o.comp)}</span></li>` : ''}
              ${o.urg ? `<li><span>Urgência</span><span class="mono">+ ${fmtBRL(o.urg)}</span></li>` : ''}
              ${o.custoRod ? `<li><span>${o.rodExtras} rodada(s) extra(s)</span><span class="mono">+ ${fmtBRL(o.custoRod)}</span></li>` : ''}
            </ul>
            <button type="button" class="btn ${i === 1 ? 'btn-pri' : 'btn-sec'}" data-acao="calc-proposta" data-opcao="${i}">Virar proposta</button>
          </section>`)).join('')}</div>${avisoUrg}${avisoRod}`;
    }
  }
  return `${cabecalho('Calculadora', `Preço a partir da sua tabela${tab.padrao ? ' (padrão: avulso R$ 100; 10/20/30 por R$ 800/1.400/1.800)' : ''}. Nada é enviado a ninguém.`)}
  <section class="card calc-caixa">
    <label for="calc-texto" class="sobretitulo">Descreva o job</label>
    <textarea id="calc-texto" data-calc="texto" rows="3" maxlength="2500" placeholder="Ex.: 10 Reels para uma clínica em Teresina, 2 rodadas, 15 dias">${esc(c.texto)}</textarea>
    <div class="barra-ferramentas" style="margin-top:10px"><button type="button" class="btn btn-pri" data-acao="calc-ler">Calcular preço</button>
      ${c.pedidoId ? `<span class="texto-sec">Do pedido de ${esc(c.clienteNome || '')}</span>` : ''}
      ${c.lido.valor ? `<span class="tag">No texto: ${fmtBRL(c.lido.valor)}</span>` : ''}${c.lido.prazoDias ? `<span class="tag">Prazo: ${c.lido.prazoDias} dias</span>` : ''}</div>
  </section>
  ${c.calculado ? `<section class="secao"><p class="sobretitulo">O que faltou</p>${perguntas}</section>` : ''}
  <section class="secao" id="calc-resultado">${resultado}</section>`;
}

/* ---------- Proposta: dados padrão a partir do que foi confirmado ---------- */
function tituloProposta(d) {
  const ent = d.entrega || 'vídeos editados';
  return num(d.qtd) > 1 ? `Pacote de ${num(d.qtd)} ${ent}` : `${num(d.qtd) || 1} ${ent}`;
}
function cronogramaPadrao(prazo) {
  const p = Math.max(3, Math.round(num(prazo)) || 10);
  const primeira = Math.max(1, Math.round(p * 0.5));
  const rev = Math.max(1, Math.round(p * 0.3));
  const fim = Math.max(1, p - 1 - primeira - rev);
  return [
    { etapa: 'Material e referências', dias_uteis: 1, voce_faz: 'Envia os brutos, a logo e 2 ou 3 referências de que gosta.' },
    { etapa: 'Primeira versão', dias_uteis: primeira, voce_faz: 'Nada: eu edito e mando para você ver.' },
    { etapa: 'Revisões', dias_uteis: rev, voce_faz: 'Assiste e manda os ajustes num só lugar.' },
    { etapa: 'Entrega final', dias_uteis: fim, voce_faz: 'Baixa os arquivos prontos para postar.' },
  ];
}
/* Monta a proposta com EXATAMENTE o que foi confirmado no passo 2 (valor, quantidade, prazo, rodadas, cidade, cliente). */
function propostaDeConfere(d, extra = {}) {
  const qtd = Math.max(1, Math.round(num(d.qtd)) || 1);
  const ent = (d.entrega || 'vídeos editados').trim();
  const prazo = Math.round(num(d.prazoDias)) || null;
  const rodadas = d.rodadas === null || d.rodadas === '' || d.rodadas === undefined ? 2 : Math.round(num(d.rodadas));
  const nomeCli = (d.cliente || '').trim();
  return Object.assign({
    id: uid('pp'), pedidoId: '', clienteId: '', clienteNome: nomeCli,
    titulo: (d.titulo || '').trim() || tituloProposta(Object.assign({}, d, { qtd, entrega: ent })),
    carta: `Oi${nomeCli ? `, ${nomeCli}` : ''}! Obrigado por me chamar. Montei esta proposta com o que você me contou: ${qtd} ${ent}${prazo ? ` em ${prazo} dias` : ''}. Aqui embaixo está o que entra, o prazo de cada etapa e o investimento. Qualquer dúvida, me chama no WhatsApp.`,
    objetivos: ['Ter vídeos com cara profissional, no padrão da sua marca', 'Prender a atenção nos primeiros segundos', 'Postar com frequência sem você perder tempo editando'],
    passos: ['Entendo o seu público e as referências que você gosta', 'Edito com ritmo, legenda, trilha e cor', `Ajusto em até ${rodadas} rodada(s) até ficar do seu jeito`],
    ficha: { entregas: `${qtd} ${ent}`, prazo_dias: prazo, cidade: (d.cidade || '').trim(), tipo: 'Edição de vídeo' },
    trabalhos: [],
    entregas: {
      itens: [{ qtd, descricao: ent, specs: 'Vertical 9:16, legenda, trilha e correção de cor' }],
      incluido: ['Edição completa com cortes e ritmo', 'Legenda', 'Trilha e efeitos sonoros', 'Correção de cor', `${rodadas} rodada(s) de revisão`],
      nao_incluido: ['Gravação e captação', 'Roteiro', 'Postagem nas redes'],
    },
    cronograma: cronogramaPadrao(prazo),
    rodadas, valor: d.valor === null || d.valor === '' || d.valor === undefined ? null : num(d.valor),
    pagamento: '50% para começar e 50% na entrega, por Pix.',
    validade: addDias(hojeISO(), 15),
    status: 'rascunho', enviadaEm: null, visualizadaEm: null, aprovadaEm: null, aprovadaPor: '', pagaEm: null, token: '',
  }, extra);
}
const linkProposta = (p) => (p && p.token ? `${URL_PROPOSTA}?t=${encodeURIComponent(p.token)}` : '');
function tagStatusProp(s) {
  const cls = s === 'paga' || s === 'aprovada' ? 'ok' : s === 'visualizada' ? 'atencao' : s === 'recusada' ? 'atrasado' : '';
  return `<span class="tag ${cls}">${esc(rotulo(STATUS_PROP, s || 'rascunho'))}</span>`;
}
const proposta = (id) => S.propostas.find((p) => p.id === id);
const pedido = (id) => S.pedidos.find((p) => p.id === id);

/* ---------- Propostas: lista, assistente de 3 passos e editor ---------- */
function vPropostas() {
  if (UI.wiz) return vAssistente();
  if (UI.propSel && proposta(UI.propSel)) return vEditorProposta(proposta(UI.propSel));
  UI.propSel = null; UI.rasc = null;
  const lista = [...S.propostas].sort((a, b) => (b.enviadaEm || b.id).localeCompare(a.enviadaEm || a.id));
  const abertas = S.propostas.filter((p) => ['enviada', 'visualizada', 'aprovada'].includes(p.status));
  const pagas = S.propostas.filter((p) => p.status === 'paga');
  const enviadas = S.propostas.filter((p) => p.status !== 'rascunho');
  const aviso = avisosBanco.has('propostas') ? '<div class="alerta">O banco ainda não tem a tabela nova de propostas. Rode o schema atualizado no Supabase.</div>' : '';
  return `${cabecalho('Propostas', 'Conta o job, confere, manda o link e acompanha.', '<button type="button" class="btn btn-pri" data-acao="nova-proposta">Nova proposta</button>')}
  ${aviso}
  <div class="grade-cards">
    ${card('Em aberto', fmtBRL(soma(abertas, (p) => p.valor)), `${abertas.length} proposta(s) esperando`)}
    ${card('Pagas', fmtBRL(soma(pagas, (p) => p.valor)), `${pagas.length} proposta(s)`)}
    ${card('Fechamento', enviadas.length ? `${Math.round((S.propostas.filter((p) => ['aprovada', 'paga'].includes(p.status)).length / enviadas.length) * 100)}%` : '—', 'Aprovadas ou pagas ÷ enviadas')}
  </div>
  <div class="tabela-envolve secao"><table>
    <thead><tr><th>Proposta</th><th>Cliente</th><th class="num">Valor</th><th>Status</th><th>Movimento</th></tr></thead>
    <tbody>${lista.map((p) => `<tr class="clicavel" data-acao="abrir-proposta" data-id="${esc(p.id)}">
      <td>${esc(p.titulo || 'Sem título')}</td><td><span class="nome-cliente">${esc(p.clienteNome || '—')}</span></td>
      <td class="num mono">${p.valor === null ? '—' : fmtBRL(p.valor)}</td><td>${tagStatusProp(p.status)}</td>
      <td class="texto-sec">${esc(movimentoProposta(p))}</td></tr>`).join('')
      || '<tr><td colspan="5" class="vazio">Nenhuma proposta ainda. Use "Nova proposta".</td></tr>'}</tbody></table></div>`;
}
function movimentoProposta(p) {
  if (p.status === 'paga') return `Paga ${haQuanto(p.pagaEm)}`;
  if (p.status === 'aprovada') return `Aprovada ${haQuanto(p.aprovadaEm)}${p.aprovadaPor ? ` por ${p.aprovadaPor}` : ''}`;
  if (p.status === 'visualizada') return `Aberta ${haQuanto(p.visualizadaEm)}`;
  if (p.status === 'enviada') return `Enviada ${haQuanto(p.enviadaEm)}`;
  return 'Rascunho';
}
function passosWiz(n) {
  return `<ol class="passos-wiz" aria-label="Passos">${['Briefing', 'Confere', 'Proposta'].map((r, i) => `<li class="${i + 1 === n ? 'atual' : i + 1 < n ? 'feito' : ''}"><span class="mono">0${i + 1}</span>${r}</li>`).join('')}</ol>`;
}
function vAssistente() {
  const w = UI.wiz;
  if (w.passo === 1) {
    return `${cabecalho('Nova proposta', 'Passo 1 de 3', '<button type="button" class="btn btn-fantasma" data-acao="wiz-cancelar">Cancelar</button>')}
    ${passosWiz(1)}
    <section class="card wiz-caixa">
      <h2 class="wiz-tit">Me conta do job em uma frase.</h2>
      <label for="wiz-briefing" class="texto-sec">Quem é o cliente, quantos vídeos, prazo, valor, cidade e rodadas. O que faltar você completa no próximo passo.</label>
      <textarea id="wiz-briefing" data-wiz="briefing" rows="4" maxlength="2500">${esc(w.briefing || '')}</textarea>
      <p class="exemplo"><span class="sobretitulo">Exemplo de bom briefing</span>"Pacote de 10 Reels editados para uma clínica odontológica em Teresina, 2 rodadas, 15 dias, R$ 800."</p>
      <div class="dialogo-rodape"><button type="button" class="btn btn-pri" data-acao="wiz-entender">Continuar →</button></div>
    </section>`;
  }
  const d = w.dados;
  const linha = (campo, rot, tipo = 'text', extra = '') => `<div class="confere-linha"><label for="wz-${campo}">${rot}</label>
    <input id="wz-${campo}" type="${tipo}" data-wiz-d="${campo}" value="${esc(d[campo] ?? '')}"${tipo === 'number' ? ' min="0" step="any" inputmode="decimal"' : ''}${extra} autocomplete="off"></div>`;
  return `${cabecalho('Nova proposta', 'Passo 2 de 3', '<button type="button" class="btn btn-fantasma" data-acao="wiz-cancelar">Cancelar</button>')}
  ${passosWiz(2)}
  <section class="card wiz-caixa">
    <p class="sobretitulo">Confere</p>
    <h2 class="wiz-tit">Olha o que eu entendi.</h2>
    <p class="texto-sec">Corrija o que estiver errado. O que ficar aqui vai igualzinho para a proposta.</p>
    <div class="confere">
      ${linha('titulo', 'O projeto')}
      ${linha('cliente', 'Cliente', 'text', ' required')}
      <div class="confere-linha"><label for="wz-clienteId">Ligar a um cliente do hub</label><select id="wz-clienteId" data-wiz-d="clienteId">
        ${opcoesClientes(d.clienteId, true, 'Cliente novo (nenhum)').map(([k, r]) => `<option value="${esc(k)}"${k === (d.clienteId || '') ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select></div>
      ${linha('qtd', 'Quantidade de vídeos', 'number')}
      ${linha('entrega', 'Tipo de entrega')}
      ${linha('prazoDias', 'Prazo (dias)', 'number')}
      ${linha('valor', 'Valor (R$)', 'number')}
      ${linha('cidade', 'Cidade')}
      ${linha('rodadas', 'Rodadas de revisão', 'number')}
    </div>
    <div class="dialogo-rodape"><button type="button" class="btn btn-fantasma esq" data-acao="wiz-voltar">Corrigir a descrição</button>
      <button type="button" class="btn btn-pri" data-acao="wiz-gerar">Gerar proposta →</button></div>
  </section>`;
}
function checklistProposta(p) {
  const itens = [
    [!!(S.config.fotoUrl && (S.config.nomePublico || '').trim()), 'Sua foto e seu nome na capa', 'Configurações'],
    [(p.trabalhos || []).some((t) => /^https?:\/\//i.test(t.url || '')), 'Pelo menos 1 trabalho escolhido (até 3)'],
    [num(p.valor) > 0 && ((p.entregas || {}).itens || []).some((i) => num(i.qtd) > 0), 'Valor e quantidade conferidos'],
    [!!(S.config.pixChave || '').trim(), 'Chave Pix para o cliente pagar', 'Configurações'],
    [p.status !== 'rascunho', 'Enviar a proposta'],
  ];
  const feitos = itens.filter((i) => i[0]).length;
  return `<aside class="checklist" aria-label="Antes de enviar">
    <h2>Antes de enviar</h2>
    <p class="texto-sec">O cliente vê seu nome, sua foto, seus trabalhos e o Pix nesta página.</p>
    ${barra((feitos / itens.length) * 100)}
    <ul>${itens.map(([ok, txt, onde]) => `<li class="${ok ? 'feito' : ''}"><span class="check" aria-hidden="true">${ok ? '✓' : ''}</span><span>${esc(txt)}${!ok && onde ? ` <a href="#configuracoes">(${onde})</a>` : ''}</span></li>`).join('')}</ul>
    <div class="checklist-acoes">
      <button type="button" class="btn btn-pri" data-acao="prop-whatsapp">Enviar pelo WhatsApp</button>
      <button type="button" class="btn btn-sec" data-acao="prop-copiar">Copiar link</button>
      ${p.status === 'rascunho' ? '<button type="button" class="btn btn-fantasma" data-acao="prop-enviada">Já enviei por outro canal</button>' : ''}
      ${p.token && p.status !== 'rascunho' ? `<a class="btn btn-fantasma" href="${esc(linkProposta(p))}" target="_blank" rel="noopener noreferrer">Ver como o cliente</a>` : ''}
      ${p.status !== 'paga' && p.status !== 'rascunho' ? '<button type="button" class="btn btn-sec" data-acao="prop-paga">Marcar como paga</button>' : ''}
    </div>
  </aside>`;
}
/* Rascunho local da proposta aberta: o que é digitado fica aqui até "Salvar". */
const CAMPOS_EDITAVEIS = ['titulo', 'clienteNome', 'clienteId', 'carta', 'objetivos', 'passos', 'ficha', 'trabalhos', 'entregas', 'cronograma', 'rodadas', 'valor', 'pagamento', 'validade'];
function rascunhoDe(p) {
  if (!UI.rasc || UI.rasc.id !== p.id) {
    const r = JSON.parse(JSON.stringify(p));
    r.ficha = Object.assign({ entregas: '', prazo_dias: null, cidade: '', tipo: '' }, r.ficha || {});
    r.entregas = Object.assign({ itens: [], incluido: [], nao_incluido: [] }, r.entregas || {});
    r.trabalhos = [0, 1, 2].map((i) => Object.assign({ titulo: '', url: '' }, (r.trabalhos || [])[i] || {}));
    UI.rasc = r; UI.rascSujo = false;
  }
  return UI.rasc;
}
function vEditorProposta(p) {
  const r = rascunhoDe(p);
  const inp = (path, val, extra = '', tipo = 'text') => `<input type="${tipo}" data-pp="${path}" value="${esc(val ?? '')}"${tipo === 'number' ? ' min="0" step="any" inputmode="decimal"' : ''}${extra} autocomplete="off">`;
  const area = (path, val, linhas = 3, extra = '') => `<textarea data-pp="${path}" rows="${linhas}"${extra}>${esc(val ?? '')}</textarea>`;
  const linhas = (arr) => (arr || []).join('\n');
  const bloco = (n, tit, corpo) => `<section class="bloco-prop" id="bloco-${n}"><p class="sobretitulo"><span class="mono">${String(n).padStart(2, '0')}</span> ${tit}</p>${corpo}</section>`;
  const link = linkProposta(p);
  return `${cabecalho(p.titulo || 'Proposta', `${tagStatusProp(p.status)} <span class="texto-sec">${esc(movimentoProposta(p))}</span>`,
    `<button type="button" class="btn btn-fantasma" data-acao="prop-voltar">← Propostas</button>
     <button type="button" class="btn btn-perigo" data-acao="prop-excluir">Excluir</button>
     <button type="button" class="btn btn-pri" data-acao="prop-salvar">Salvar alterações</button>`)}
  ${UI.rascSujo ? '<div class="alerta">Há alterações não salvas nesta proposta.</div>' : ''}
  <div class="editor-prop">
    <div class="editor-blocos">
      ${bloco(0, 'Capa', `<div class="capa-prev">${fotoPerfil('avatar-g')}<div><p class="sobretitulo">Uma proposta de ${esc(nomePublico())} para você</p>
        <p class="capa-ola">Olá, ${esc(r.clienteNome || 'cliente')}.</p></div></div>
        <div class="form-grade"><div class="form-campo"><label>Cliente (como aparece na capa)</label>${inp('clienteNome', r.clienteNome, ' aria-label="Nome do cliente"')}</div>
        <div class="form-campo"><label>Título</label>${inp('titulo', r.titulo, ' aria-label="Título da proposta"')}</div></div>`)}
      ${bloco(1, 'Carta', `<div class="form-campo"><label>Mensagem em seu nome</label>${area('carta', r.carta, 4, ' aria-label="Carta"')}</div>
        <div class="form-grade"><div class="form-campo"><label>O que eu entendi (um por linha)</label>${area('objetivos', linhas(r.objetivos), 3, ' data-tipo="linhas" aria-label="Objetivos"')}</div>
        <div class="form-campo"><label>Como eu faria (um por linha)</label>${area('passos', linhas(r.passos), 3, ' data-tipo="linhas" aria-label="Como eu faria"')}</div></div>`)}
      ${bloco(2, 'Ficha', `<div class="form-grade">
        <div class="form-campo"><label>Prazo (dias)</label>${inp('ficha.prazo_dias', r.ficha.prazo_dias, ' data-tipo="int" aria-label="Prazo em dias"', 'number')}</div>
        <div class="form-campo"><label>Cidade</label>${inp('ficha.cidade', r.ficha.cidade, ' aria-label="Cidade"')}</div>
        <div class="form-campo"><label>Tipo de projeto</label>${inp('ficha.tipo', r.ficha.tipo, ' aria-label="Tipo de projeto"')}</div>
        <div class="form-campo"><label>Entregas</label><p class="mono texto-sec ficha-entregas">${esc(resumoItens(r.entregas.itens) || '—')}</p></div></div>`)}
      ${bloco(3, 'A prova: até 3 trabalhos', `<p class="texto-sec nota">Cole o link de Reels seus que combinam com este cliente.</p>
        ${r.trabalhos.map((t, i) => `<div class="form-grade linha-trabalho"><div class="form-campo"><label>Trabalho ${i + 1}: título</label>${inp(`trabalhos.${i}.titulo`, t.titulo, ` aria-label="Título do trabalho ${i + 1}"`)}</div>
          <div class="form-campo"><label>Link</label>${inp(`trabalhos.${i}.url`, t.url, ` placeholder="https://www.instagram.com/reel/..." aria-label="Link do trabalho ${i + 1}"`, 'url')}</div></div>`).join('')}`)}
      ${bloco(4, 'Entregas', `<div class="tabela-envolve"><table class="tabela-edit"><thead><tr><th class="num">Qtd.</th><th>Descrição</th><th>Detalhes</th><th></th></tr></thead><tbody>
        ${r.entregas.itens.map((it, i) => `<tr><td class="num">${inp(`entregas.itens.${i}.qtd`, it.qtd, ` data-tipo="int" class="campo-num" aria-label="Quantidade do item ${i + 1}"`, 'number')}</td>
          <td>${inp(`entregas.itens.${i}.descricao`, it.descricao, ` aria-label="Descrição do item ${i + 1}"`)}</td><td>${inp(`entregas.itens.${i}.specs`, it.specs, ` aria-label="Detalhes do item ${i + 1}"`)}</td>
          <td><button type="button" class="btn btn-fantasma btn-mini" data-acao="pp-tirar" data-lista="entregas.itens" data-i="${i}" aria-label="Tirar item ${i + 1}">Tirar</button></td></tr>`).join('')}
        </tbody></table></div><button type="button" class="btn btn-sec btn-mini" data-acao="pp-mais" data-lista="entregas.itens">+ Item</button>
        <div class="form-grade" style="margin-top:12px"><div class="form-campo"><label>Incluído (um por linha)</label>${area('entregas.incluido', linhas(r.entregas.incluido), 5, ' data-tipo="linhas" aria-label="Incluído"')}</div>
        <div class="form-campo"><label>Não incluído (um por linha)</label>${area('entregas.nao_incluido', linhas(r.entregas.nao_incluido), 5, ' data-tipo="linhas" aria-label="Não incluído"')}</div></div>`)}
      ${bloco(5, 'Cronograma', `<div class="tabela-envolve"><table class="tabela-edit"><thead><tr><th>Etapa</th><th class="num">Dias úteis</th><th>Você nessa etapa</th><th></th></tr></thead><tbody>
        ${(r.cronograma || []).map((c, i) => `<tr><td>${inp(`cronograma.${i}.etapa`, c.etapa, ` aria-label="Etapa ${i + 1}"`)}</td>
          <td class="num">${inp(`cronograma.${i}.dias_uteis`, c.dias_uteis, ` data-tipo="int" class="campo-num" aria-label="Dias úteis da etapa ${i + 1}"`, 'number')}</td>
          <td>${inp(`cronograma.${i}.voce_faz`, c.voce_faz, ` aria-label="O que o cliente faz na etapa ${i + 1}"`)}</td>
          <td><button type="button" class="btn btn-fantasma btn-mini" data-acao="pp-tirar" data-lista="cronograma" data-i="${i}" aria-label="Tirar etapa ${i + 1}">Tirar</button></td></tr>`).join('')}
        </tbody></table></div><button type="button" class="btn btn-sec btn-mini" data-acao="pp-mais" data-lista="cronograma">+ Etapa</button>
        <p class="texto-sec nota">Total: ${soma(r.cronograma || [], (c) => c.dias_uteis)} dias úteis.</p>`)}
      ${bloco(6, 'Revisões', `<div class="form-grade"><div class="form-campo"><label>Rodadas incluídas</label>${inp('rodadas', r.rodadas, ' data-tipo="int" aria-label="Rodadas incluídas"', 'number')}</div>
        <p class="texto-sec nota" style="align-self:end">"${num(r.rodadas)} rodada(s) incluída(s). Nada é finalizado sem o seu ok."</p></div>`)}
      ${bloco(7, 'Investimento', `<div class="form-grade">
        <div class="form-campo"><label>Total (R$)</label>${inp('valor', r.valor, ' data-tipo="num" aria-label="Valor total"', 'number')}</div>
        <div class="form-campo"><label>Válida até</label>${inp('validade', r.validade, ' aria-label="Validade"', 'date')}</div>
        <div class="form-campo inteiro"><label>Pagamento</label>${inp('pagamento', r.pagamento, ' aria-label="Forma de pagamento"')}</div></div>
        <p class="invest-total mono">${r.valor === null || r.valor === '' ? 'R$ —' : fmtBRL(r.valor)}</p>`)}
      <p class="texto-sec nota">Link do cliente: <span class="mono">${link ? esc(link) : 'gerado pelo banco ao salvar'}</span>${p.status === 'rascunho' ? ' · só abre depois de enviada' : ''}</p>
    </div>
    ${checklistProposta(Object.assign({}, p, r, { status: p.status }))}
  </div>`;
}
function resumoItens(itens) { return (itens || []).filter((i) => num(i.qtd) > 0 || i.descricao).map((i) => `${num(i.qtd)} ${i.descricao || ''}`.trim()).join(' + '); }
function setCaminho(obj, caminho, valor) {
  const ks = caminho.split('.');
  let o = obj;
  for (let i = 0; i < ks.length - 1; i++) { const k = ks[i]; if (o[k] === undefined || o[k] === null) o[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[k]; }
  o[ks[ks.length - 1]] = valor;
}
function getCaminho(obj, caminho) { return caminho.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj); }
function valorCampoPP(el) {
  const t = el.dataset.tipo;
  if (t === 'linhas') return el.value.split('\n').map((x) => x.trim()).filter(Boolean);
  if (t === 'int') return el.value === '' ? null : Math.round(num(el.value.replace(',', '.')));
  if (t === 'num') return el.value === '' ? null : num(el.value.replace(',', '.'));
  return el.value;
}
/* Junta o rascunho com a versão atual do banco: só os campos editáveis saem do rascunho. */
function propostaParaSalvar(atual, r) {
  const o = Object.assign({}, atual);
  for (const k of CAMPOS_EDITAVEIS) o[k] = JSON.parse(JSON.stringify(r[k] ?? null));
  o.trabalhos = (r.trabalhos || []).map((t) => ({ titulo: String(t.titulo || '').trim(), url: String(t.url || '').trim() }))
    .filter((t) => t.url && /^https?:\/\//i.test(t.url)).slice(0, 3);
  o.entregas = Object.assign({}, r.entregas, { itens: (r.entregas.itens || []).filter((i) => num(i.qtd) > 0 || String(i.descricao || '').trim()).map((i) => ({ qtd: Math.round(num(i.qtd)), descricao: String(i.descricao || '').trim(), specs: String(i.specs || '').trim() })) });
  o.ficha = Object.assign({}, r.ficha, { entregas: resumoItens(o.entregas.itens) });
  o.cronograma = (r.cronograma || []).filter((c) => String(c.etapa || '').trim()).map((c) => ({ etapa: String(c.etapa).trim(), dias_uteis: Math.round(num(c.dias_uteis)), voce_faz: String(c.voce_faz || '').trim() }));
  return o;
}
async function salvarRascunho({ silencioso = false } = {}) {
  const atual = proposta(UI.propSel);
  if (!atual || !UI.rasc) return atual || null;
  const obj = propostaParaSalvar(atual, UI.rasc);
  const r = await gravar('propostas', obj, atual);
  if (!r.ok) return null;
  UI.rasc = null; UI.rascSujo = false;
  if (!silencioso) toast('Proposta salva.');
  return proposta(UI.propSel);
}
async function mudarStatusProposta(p, campos) {
  const atual = proposta(p.id) || p;
  const r = await gravar('propostas', Object.assign({}, atual, campos), atual);
  return r.ok ? r.obj : null;
}
async function mudarPedido(id, campos) {
  const atual = pedido(id);
  if (!atual) return true;
  return (await gravar('pedidos', Object.assign({}, atual, campos), atual)).ok;
}
async function copiarTexto(txt) {
  try { await navigator.clipboard.writeText(txt); return true; } catch {
    const ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}
const soDigitos = (t) => String(t || '').replace(/\D/g, '');
function numeroWhats(p) {
  const c = cliente(p.clienteId);
  let n = soDigitos(c && c.whatsapp);
  if (n && n.length <= 11) n = `55${n}`;
  return n;
}
async function marcarEnviada(p) {
  if (p.status !== 'rascunho') return p;
  const novo = await mudarStatusProposta(p, { status: 'enviada', enviadaEm: new Date().toISOString() });
  if (novo && novo.pedidoId) await mudarPedido(novo.pedidoId, { status: 'proposta_enviada', propostaId: novo.id });
  return novo;
}
/* Pago: lançamento no Financeiro e, se tiver cliente, o pacote. */
async function marcarPaga(p) {
  const c = cliente(p.clienteId);
  const qtd = soma(((p.entregas || {}).itens) || [], (i) => i.qtd);
  const pac = S.pacotes.find((x) => num(x.videos) === qtd && qtd > 0);
  const podePacote = !!c && !!pac && (!c.pacoteId || saldo(c).u === 0 || saldo(c).r === 0);
  const campos = [
    { secao: `${p.titulo} · ${p.valor === null ? 'sem valor' : fmtBRL(p.valor)}` },
    { nome: 'lanc', rotulo: 'Criar lançamento recebido no Financeiro?', tipo: 'select', opcoes: [['sim', 'Sim, criar'], ['nao', 'Não']], inteiro: true },
  ];
  if (c && pac) {
    campos.push(podePacote
      ? { nome: 'pacote', rotulo: `Começar o ${pac.nome} para ${c.nome} hoje?`, tipo: 'select', opcoes: [['sim', 'Sim, saldo 0 de ' + num(pac.videos)], ['nao', 'Não']], inteiro: true }
      : { secao: `${c.nome} ainda tem saldo no pacote atual. Para trocar, use "Renovar pacote" na ficha do cliente.` });
  }
  abrirForm({
    titulo: 'Marcar como paga',
    rotuloSalvar: 'Marcar como paga',
    valores: { lanc: 'sim', pacote: podePacote ? 'sim' : 'nao' },
    campos,
    async aoSalvar(v) {
      const agora = new Date().toISOString();
      const novo = await mudarStatusProposta(p, { status: 'paga', pagaEm: agora });
      if (!novo) return false;
      if (v.lanc === 'sim') {
        const l = { id: uid('lc'), clienteId: p.clienteId || '', descricao: [p.titulo, p.clienteNome].filter(Boolean).join(' · ') || 'Proposta', valor: num(p.valor), vencimento: hojeISO(), status: 'pago', pagoEm: hojeISO() };
        if ((await gravar('lancamentos', l, null)).ok) toast('Lançamento criado no Financeiro.');
      }
      if (v.pacote === 'sim' && podePacote) {
        const atualC = cliente(c.id);
        const r = await gravar('clientes', Object.assign({}, atualC, { pacoteId: pac.id, pacoteInicio: hojeISO(), videosTotal: num(pac.videos), videosUsados: 0, status: 'ativo' }), atualC);
        if (r.ok) toast(`${pac.nome} começou para ${c.nome}.`);
      }
      if (novo.pedidoId) await mudarPedido(novo.pedidoId, { status: 'fechado' });
      toast('Proposta marcada como paga.');
      return true;
    },
  });
}

/* ---------- Orçamentos (fila de pedidos) ---------- */
function vOrcamentos() {
  const aba = STATUS_PEDIDO.some(([k]) => k === UI.pedAba) ? UI.pedAba : 'novo';
  const lista = S.pedidos.filter((p) => p.status === aba).sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''));
  const abas = `<div class="abas" role="tablist">${STATUS_PEDIDO.map(([k, r]) => `<button type="button" role="tab" class="aba" aria-selected="${k === aba}" data-acao="ped-aba" data-aba="${k}">${r} <span class="mono">${S.pedidos.filter((p) => p.status === k).length}</span></button>`).join('')}</div>`;
  const aviso = avisosBanco.has('pedidos') ? '<div class="alerta">O banco ainda não tem a tabela de pedidos. Rode o schema atualizado no Supabase.</div>' : '';
  const itens = lista.map((p) => {
    const pr = proposta(p.propostaId);
    return `<li class="pedido"><div class="pedido-cab"><span class="nome-cliente pedido-nome">${esc(p.nome)}</span><span class="tag">${esc(rotulo(CANAIS, p.canal || 'outro'))}</span>
        <span class="texto-sec mono">${esc(haQuanto(p.criadoEm))}</span>${pr ? tagStatusProp(pr.status) : ''}</div>
      <p class="pedido-msg">${esc(p.mensagem || '')}</p>
      ${p.status === 'perdido' && p.motivoPerda ? `<p class="texto-sec">Motivo: ${esc(p.motivoPerda)}</p>` : ''}
      <div class="barra-ferramentas">
        ${p.status === 'novo' || p.status === 'proposta_enviada' ? `<button type="button" class="btn btn-sec btn-mini" data-acao="pedido-calcular" data-id="${esc(p.id)}">Calcular</button>` : ''}
        ${pr ? `<button type="button" class="btn btn-sec btn-mini" data-acao="abrir-proposta" data-id="${esc(pr.id)}">Ver proposta</button>`
    : `<button type="button" class="btn btn-pri btn-mini" data-acao="pedido-proposta" data-id="${esc(p.id)}">Fazer proposta</button>`}
        ${p.status !== 'fechado' ? `<button type="button" class="btn btn-fantasma btn-mini" data-acao="pedido-fechado" data-id="${esc(p.id)}">Fechou</button>` : ''}
        ${p.status !== 'perdido' ? `<button type="button" class="btn btn-fantasma btn-mini" data-acao="pedido-perdido" data-id="${esc(p.id)}">Perdi</button>` : ''}
        ${p.status === 'perdido' || p.status === 'fechado' ? `<button type="button" class="btn btn-fantasma btn-mini" data-acao="pedido-reabrir" data-id="${esc(p.id)}">Reabrir</button>` : ''}
        <button type="button" class="btn btn-fantasma btn-mini" data-acao="pedido-editar" data-id="${esc(p.id)}">Editar</button>
      </div></li>`;
  }).join('');
  const motivos = aba === 'perdido' ? resumoMotivos() : '';
  return `${cabecalho('Orçamentos', 'Cole a mensagem do cliente. Ela vira briefing, preço e proposta.', '<button type="button" class="btn btn-pri" data-acao="pedido-novo">Novo pedido</button>')}
  ${aviso}${abas}${motivos}
  <ul class="lista pedidos">${itens || `<li class="vazio">${aba === 'novo' ? 'Nenhum pedido novo. Use "Novo pedido" e cole a mensagem que chegou.' : 'Nada nesta aba.'}</li>`}</ul>`;
}
function resumoMotivos() {
  const cont = {};
  S.pedidos.filter((p) => p.status === 'perdido').forEach((p) => { const k = (p.motivoPerda || 'Sem motivo').trim(); cont[k] = (cont[k] || 0) + 1; });
  const ord = Object.entries(cont).sort((a, b) => b[1] - a[1]).slice(0, 4);
  return ord.length ? `<p class="texto-sec nota">Onde você mais perde: ${ord.map(([k, n]) => `${esc(k)} (${n})`).join(' · ')}</p>` : '';
}
function formPedido(p) {
  const novo = !p;
  abrirForm({
    titulo: novo ? 'Novo pedido' : 'Editar pedido',
    rotuloSalvar: novo ? 'Salvar e calcular' : 'Salvar',
    valores: p || { canal: 'whatsapp' },
    campos: [
      { nome: 'nome', rotulo: 'Quem pediu', obrigatorio: true, placeholder: 'Nome ou @perfil' },
      { nome: 'canal', rotulo: 'Chegou por', tipo: 'select', opcoes: CANAIS },
      { nome: 'mensagem', rotulo: 'Mensagem do cliente (cole aqui)', tipo: 'textarea', linhas: 5, inteiro: true, obrigatorio: true },
    ],
    async aoSalvar(v) {
      const obj = Object.assign({ id: uid('pd'), criadoEm: new Date().toISOString(), status: 'novo', motivoPerda: '', clienteId: '', propostaId: '' }, p || {}, v);
      const r = await gravar('pedidos', obj, p || null);
      if (!r.ok) return false;
      if (novo) {
        UI.calc = novaCalc(obj.mensagem, { pedidoId: obj.id, clienteNome: obj.nome });
        UI.visao = 'calculadora';
        history.replaceState(null, '', `${location.pathname}${location.search}#calculadora`);
        toast('Pedido salvo. Confira o preço.');
      }
      return true;
    },
    aoExcluir: novo ? null : async () => {
      if (!(await confirmar(`Excluir o pedido de ${p.nome}?`))) return false;
      return apagar('pedidos', p.id);
    },
  });
}
function formPerdido(p) {
  abrirForm({
    titulo: `Perdi o pedido de ${p.nome}`,
    rotuloSalvar: 'Marcar como perdido',
    valores: { motivo: p.motivoPerda || '' },
    campos: [
      { nome: 'motivoSel', rotulo: 'Motivo', tipo: 'select', obrigatorio: true, opcoes: [['', 'Escolha'], ['Preço', 'Preço'], ['Prazo', 'Prazo'], ['Sumiu / não respondeu', 'Sumiu / não respondeu'], ['Fechou com outro', 'Fechou com outro'], ['Fora do que eu faço', 'Fora do que eu faço'], ['Outro', 'Outro']] },
      { nome: 'motivo', rotulo: 'Detalhe (obrigatório se "Outro")', inteiro: true },
    ],
    async aoSalvar(v) {
      const motivo = v.motivoSel === 'Outro' ? v.motivo : [v.motivoSel, v.motivo].filter(Boolean).join(': ');
      if (!v.motivoSel || !motivo.trim()) { toast('Diga o motivo: é assim que você aprende onde perde.', 'atencao'); return false; }
      return mudarPedido(p.id, { status: 'perdido', motivoPerda: motivo.trim() });
    },
  });
}

/* ---------- Faturamento por cliente ---------- */
function vFaturamento() {
  const proxCobranca = (c) => (mensal(c) ? dataCobranca(c) : vencimentoPacote(c));
  const pagantes = S.clientes.filter((c) => c.status === 'ativo' && (c.pacoteId || mensal(c) || S.lancamentos.some((l) => l.clienteId === c.id)))
    .sort((a, b) => (proxCobranca(a) || '9999').localeCompare(proxCobranca(b) || '9999'));
  const pix = (S.config.pixChave || '').trim();
  const cards = pagantes.map((c) => {
    const p = pacote(c.pacoteId);
    const s = saldo(c);
    const venc = proxCobranca(c);
    const hist = S.lancamentos.filter((l) => l.clienteId === c.id).sort((a, b) => (b.pagoEm || b.vencimento || '').localeCompare(a.pagoEm || a.vencimento || '')).slice(0, 5);
    const clsSaldo = s.t && s.r === 0 ? 'atrasado' : s.t && s.r <= 2 ? 'atencao' : '';
    const vencido = venc && venc < hojeISO();
    return `<article class="fat-card">
      <div class="fat-cab"><div><h2 class="nome-cliente">${esc(c.nome)}</h2><p class="texto-sec">${esc(contratoTexto(c))}${c.whatsapp ? ` · <span class="mono">${esc(c.whatsapp)}</span>` : ''}</p></div>
        <p class="fat-valor mono">${mensal(c) ? (c.valor === null || c.valor === undefined ? '—' : `${fmtBRL(c.valor)}/vídeo`) : p ? fmtBRL(p.valor) : '—'}</p></div>
      <dl class="dados">
        ${mensal(c) ? linhasMensal(c) : `<dt>Saldo</dt><dd><span class="mono">${s.u} de ${s.t}</span> · <span class="${clsSaldo ? `cor-${clsSaldo}` : 'texto-sec'}">${s.r} ${s.r === 1 ? 'restante' : 'restantes'}</span>${barra(s.t ? (s.u / s.t) * 100 : 0, clsSaldo)}</dd>`}
        ${linhaRecebido(c)}
        <dt>Próxima cobrança</dt><dd class="mono ${vencido ? 'cor-atrasado' : ''}">${venc ? `${fmtData(venc)}${vencido ? ' · vencida' : ''}` : '—'}</dd>
        <dt>Pix à vista</dt><dd>${pix ? `<span class="mono">${esc(pix)}</span>` : '<a href="#configuracoes">Cadastrar chave Pix</a>'}</dd>
      </dl>
      <h3 class="fat-hist-tit">Pagamentos</h3>
      <ul class="fat-hist">${hist.map((l) => `<li><span class="mono texto-sec">${fmtData(l.pagoEm || l.vencimento)}</span><span>${esc(l.descricao)}</span><span class="mono">${fmtBRL(l.valor)}</span>${tagStatusLanc(l)}</li>`).join('') || '<li class="texto-sec">Nenhum lançamento.</li>'}</ul>
      <div class="barra-ferramentas">
        ${recebidoPacote(c) ? `<button type="button" class="btn btn-pri btn-mini" data-acao="registrar-recebimento" data-id="${esc(c.id)}">Registrar recebimento</button>` : ''}
        ${pix ? `<button type="button" class="btn btn-sec btn-mini" data-acao="fat-pix" data-id="${esc(c.id)}">Copiar Pix</button>` : ''}
        ${c.whatsapp ? `<button type="button" class="btn btn-sec btn-mini" data-acao="fat-cobrar" data-id="${esc(c.id)}">Cobrar no WhatsApp</button>` : ''}
        ${mensal(c) ? `<button type="button" class="btn btn-sec btn-mini" data-acao="fechar-mes" data-id="${esc(c.id)}">Fechar mês</button>` : ''}
        ${p && !mensal(c) && !porJob(c) ? `<button type="button" class="btn btn-fantasma btn-mini" data-acao="renovar-pacote" data-id="${esc(c.id)}">Renovar pacote</button>` : ''}
      </div></article>`;
  }).join('');
  const valorPacotes = soma(pagantes.filter((c) => c.contrato === 'pacote'), (c) => (pacote(c.pacoteId) ? pacote(c.pacoteId).valor : 0));
  return `${cabecalho('Faturamento', 'Um cartão por cliente pagante. O resumo do mês continua no Financeiro.', '<a class="btn btn-sec" href="#financeiro">Ver Financeiro</a>')}
  <div class="grade-cards">
    ${card('Clientes pagantes', pagantes.length, 'Ativos com pacote ou lançamento')}
    ${card('Valor dos pacotes', fmtBRL(valorPacotes), 'Soma dos pacotes atuais')}
    ${card('Vencem em 7 dias', pagantes.filter((c) => { const v = proxCobranca(c); return v && v >= hojeISO() && v <= addDias(hojeISO(), 7); }).length, 'Próximas cobranças')}
  </div>
  <div class="fat-grade secao">${cards || '<div class="ficha vazio">Nenhum cliente pagante ativo.</div>'}</div>`;
}

/* ---------- Configurações (só dono) ---------- */
function vConfiguracoes() {
  const c = S.config;
  const cx = Object.assign({}, COMPLEX_PADRAO, c.complexidade || {});
  const f = (campo, rot, valor, tipo = 'text', extra = '') => `<div class="form-campo"><label for="cf-${campo}">${rot}</label>
    <input id="cf-${campo}" name="${campo}" type="${tipo}" value="${esc(valor ?? '')}"${tipo === 'number' ? ' min="0" step="any" inputmode="decimal"' : ''}${extra} autocomplete="off"></div>`;
  return `${cabecalho('Configurações', 'O que aparece para o cliente na proposta e os ajustes da calculadora.')}
  <form id="form-config" class="config-form" novalidate>
    <section class="card"><h2>Perfil público</h2><p class="texto-sec nota">Aparece na capa da proposta. Sua foto também vale para o topo do hub e o Studio.</p>
      <div class="config-foto">${fotoPerfil('avatar-g', { url: S.config.fotoUrl || minhaFoto() })}
        <div><button type="button" class="btn btn-sec" data-acao="sua-foto">Trocar foto</button>
        <p class="texto-sec" style="font-size:12px;margin-top:6px">JPG, PNG ou WebP, até 2 MB. Troca a foto do topo, do Studio e da capa da proposta.</p></div></div>
      <div class="form-grade">
        ${f('fotoUrl', 'Ou cole o link da foto', c.fotoUrl, 'url', ' placeholder="https://..."')}
        ${f('nomePublico', 'Nome público', c.nomePublico, 'text', ' placeholder="Jefferson Carlos"')}
        ${f('whatsapp', 'WhatsApp (com DDD)', c.whatsapp, 'tel', ' placeholder="(86) 90000-0000"')}
        ${f('vagasMes', 'Vagas no mês', c.vagasMes, 'number')}
        <div class="form-campo"><label for="cf-disponivel">Disponível para novos projetos?</label><select id="cf-disponivel" name="disponivel">
          <option value="sim"${c.disponivel !== false ? ' selected' : ''}>Sim</option><option value="nao"${c.disponivel === false ? ' selected' : ''}>Não</option></select></div>
      </div></section>
    <section class="card"><h2>Pix</h2><p class="texto-sec nota">Usado no "copia e cola" que o cliente recebe depois de aprovar.</p>
      <div class="form-grade">
        ${f('pixChave', 'Chave Pix', c.pixChave)}
        ${f('pixNome', 'Nome do recebedor', c.pixNome, 'text', ' maxlength="25"')}
        ${f('pixCidade', 'Cidade do recebedor', c.pixCidade, 'text', ' maxlength="15"')}
      </div></section>
    <section class="card"><h2>Calculadora</h2><p class="texto-sec nota">Preço = tabela de Pacotes × complexidade + urgência + rodadas extras.</p>
      <div class="form-grade">
        ${f('cx_simples', 'Multiplicador: simples', cx.simples, 'number')}
        ${f('cx_media', 'Multiplicador: média', cx.media, 'number')}
        ${f('cx_alta', 'Multiplicador: alta', cx.alta, 'number')}
        ${f('urgenciaPct', 'Urgência (% a mais)', c.urgenciaPct, 'number')}
        ${f('extraRodada', 'Rodada extra (R$ por vídeo)', c.extraRodada, 'number')}
      </div></section>
    <div class="dialogo-rodape"><button type="submit" class="btn btn-pri">Salvar configurações</button></div>
  </form>`;
}
async function salvarConfiguracoes(form) {
  const fd = new FormData(form);
  const g = (k) => String(fd.get(k) ?? '').trim();
  const n = (k, padrao) => { const v = g(k); return v === '' ? padrao : num(v.replace(',', '.')); };
  const url = g('fotoUrl');
  if (url && !/^https:\/\//i.test(url)) { toast('O link da foto precisa começar com https://', 'atencao'); return; }
  const ok = await gravarConfigVarios({
    fotoUrl: url, nomePublico: g('nomePublico'), whatsapp: g('whatsapp'), vagasMes: g('vagasMes') === '' ? null : Math.round(n('vagasMes', 0)),
    disponivel: g('disponivel') !== 'nao',
    pixChave: g('pixChave'), pixNome: g('pixNome'), pixCidade: g('pixCidade'),
    urgenciaPct: n('urgenciaPct', 0), extraRodada: n('extraRodada', 0),
    complexidade: { simples: n('cx_simples', 1), media: n('cx_media', 1.2), alta: n('cx_alta', 1.5) },
  });
  if (ok) toast('Configurações salvas.');
  render();
}
/* Editor de foto: escolher, arrastar para enquadrar, zoom; sai um JPG 512x512 recortado. */
const FE = { img: null, w: 0, h: 0, zoom: 1, x: 0, y: 0, base: 1, arrasto: null };
function abrirEditorFoto() {
  const d = $('#dlg-foto'); if (!d || !EU) return;
  const atual = EU.fotoUrl || (ehDono() ? S.config.fotoUrl : '');
  FE.img = null; $('#foto-salvar').disabled = true; $('#foto-zoom').value = 1;
  $('#foto-quadro').classList.remove('tem-foto'); $('#foto-img').removeAttribute('src');
  if (atual) { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => prepararFoto(i, false); i.src = atual; }
  d.showModal();
}
function carregarFotoEditor(arquivo) {
  if (!arquivo) return;
  if (!/^image\//.test(arquivo.type)) { toast('Escolha um arquivo de imagem.', 'atencao'); return; }
  if (arquivo.size > 25 * 1024 * 1024) { toast('Imagem muito grande (acima de 25 MB).', 'atencao'); return; }
  const url = URL.createObjectURL(arquivo); const i = new Image();
  i.onload = () => { prepararFoto(i, true); URL.revokeObjectURL(url); };
  i.onerror = () => { toast('Não consegui abrir essa imagem. Tente JPG ou PNG.', 'erro'); URL.revokeObjectURL(url); };
  i.src = url;
}
function prepararFoto(i, nova) {
  const q = $('#foto-quadro').clientWidth || 280;
  FE.img = i; FE.w = i.naturalWidth; FE.h = i.naturalHeight; FE.base = q / Math.min(FE.w, FE.h);
  FE.zoom = 1; FE.x = 0; FE.y = 0; $('#foto-zoom').value = 1;
  const el = $('#foto-img'); el.src = i.src; $('#foto-quadro').classList.add('tem-foto');
  $('#foto-salvar').disabled = !nova; desenharFoto();
}
function limitarFoto() {
  const q = $('#foto-quadro').clientWidth || 280, e = FE.base * FE.zoom;
  const mx = Math.max(0, (FE.w * e - q) / 2), my = Math.max(0, (FE.h * e - q) / 2);
  FE.x = Math.min(mx, Math.max(-mx, FE.x)); FE.y = Math.min(my, Math.max(-my, FE.y));
}
function desenharFoto() {
  if (!FE.img) return; limitarFoto();
  const e = FE.base * FE.zoom, el = $('#foto-img');
  el.style.width = `${FE.w * e}px`; el.style.height = `${FE.h * e}px`;
  el.style.transform = `translate(calc(-50% + ${FE.x}px), calc(-50% + ${FE.y}px))`;
}
function ligarEditorFoto() {
  const q = $('#foto-quadro'); if (!q) return;
  $('#foto-escolher').addEventListener('click', () => $('#arquivo-foto').click());
  $('#foto-cancelar').addEventListener('click', () => $('#dlg-foto').close());
  $('#foto-zoom').addEventListener('input', (e) => { FE.zoom = Number(e.target.value) || 1; if (FE.img) $('#foto-salvar').disabled = false; desenharFoto(); });
  q.addEventListener('click', () => { if (!FE.img) $('#arquivo-foto').click(); });
  q.addEventListener('pointerdown', (e) => { if (!FE.img) return; FE.arrasto = { px: e.clientX, py: e.clientY, x: FE.x, y: FE.y }; q.setPointerCapture(e.pointerId); });
  q.addEventListener('pointermove', (e) => { if (!FE.arrasto) return; FE.x = FE.arrasto.x + e.clientX - FE.arrasto.px; FE.y = FE.arrasto.y + e.clientY - FE.arrasto.py; $('#foto-salvar').disabled = false; desenharFoto(); });
  const solta = () => { FE.arrasto = null; }; q.addEventListener('pointerup', solta); q.addEventListener('pointercancel', solta);
  q.addEventListener('wheel', (e) => { if (!FE.img) return; e.preventDefault(); FE.zoom = Math.min(4, Math.max(1, FE.zoom * (e.deltaY < 0 ? 1.06 : 0.94))); $('#foto-zoom').value = FE.zoom; $('#foto-salvar').disabled = false; desenharFoto(); }, { passive: false });
  $('#foto-salvar').addEventListener('click', salvarFotoRecortada);
}
async function salvarFotoRecortada() {
  if (!FE.img) return;
  const q = $('#foto-quadro').clientWidth || 280, e = FE.base * FE.zoom, L = 512;
  // pedaço da imagem original que aparece no quadro
  const lado = q / e, sx = FE.w / 2 - FE.x / e - lado / 2, sy = FE.h / 2 - FE.y / e - lado / 2;
  const c = document.createElement('canvas'); c.width = L; c.height = L;
  const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.fillStyle = '#0B0D0E'; ctx.fillRect(0, 0, L, L);
  try { ctx.drawImage(FE.img, sx, sy, lado, lado, 0, 0, L, L); } catch (err) { toast('Escolha a foto de novo para recortar.', 'atencao'); return; }
  let blob; try { blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)); } catch (err) { blob = null; }
  if (!blob) { toast('Escolha a foto de novo para recortar.', 'atencao'); return; }
  $('#foto-salvar').disabled = true;
  await enviarFoto(new File([blob], 'foto.jpg', { type: 'image/jpeg' }));
  $('#dlg-foto').close();
}

/* Foto de cada pessoa: bucket público "perfil", pasta = id do usuário (o banco só deixa gravar
   na própria pasta). O link vai em perfis.foto_url; o do dono vai também na capa da proposta
   (config.foto_url, gravado pelo banco). */
async function enviarFoto(arquivo) {
  if (!arquivo || !EU) return;
  if (!/^image\/(jpeg|png|webp)$/.test(arquivo.type)) { toast('Use uma foto JPG, PNG ou WEBP.', 'atencao'); return; }
  if (arquivo.size > 2 * 1024 * 1024) { toast('Foto acima de 2 MB. Diminua e tente de novo.', 'atencao'); return; } // o editor já entrega 512 px em JPG
  if (!sb.storage) { toast('Envio de foto indisponível agora. Tente mais tarde.', 'atencao'); return; }
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[arquivo.type];
  const caminho = `${EU.id}/foto-${Date.now().toString(36)}.${ext}`;
  let r;
  try { r = await sb.storage.from('perfil').upload(caminho, arquivo, { upsert: true, contentType: arquivo.type, cacheControl: '3600' }); } catch (e) { r = { error: e }; }
  if (r.error) { toast(`Foto não enviada: ${msgErro(r.error)}`, 'erro'); return; }
  const { data } = sb.storage.from('perfil').getPublicUrl(caminho);
  const url = data && data.publicUrl;
  if (!url) { toast('Foto enviada, mas sem link público. Tente de novo.', 'erro'); return; }
  let rp;
  try { rp = await sb.from('perfis').update({ foto_url: url }).eq('user_id', EU.id).select('foto_url').single(); } catch (e) { rp = { error: e }; }
  if (rp.error) { toast(`Foto não salva no perfil: ${msgErro(rp.error)}`, 'erro'); return; }
  EU.fotoUrl = rp.data.foto_url;
  if (ehDono()) S.config.fotoUrl = EU.fotoUrl; // o banco grava o mesmo em config.foto_url
  pintarUsuario();
  toast('Foto atualizada.');
  render();
}

const VIEWS = {
  studio: vStudio, clientes: vClientes, demandas: vDemandas, pacotes: vPacotes, financeiro: vFinanceiro, calendario: vCalendario, capacidade: vCapacidade,
  calculadora: vCalculadora, orcamentos: vOrcamentos, propostas: vPropostas, faturamento: vFaturamento, configuracoes: vConfiguracoes,
};
const podeVer = (v) => !!VIEWS[v] && (ehDono() || !SO_DONO.has(v));

/* ---------- Render e navegação ---------- */
function render() {
  if (!EU) return;
  const main = $('#conteudo');
  const ativo = document.activeElement;
  const foco = ativo && main.contains(ativo) && ativo.dataset ? (ativo.dataset.ui || ativo.dataset.config) : null;
  if (!podeVer(UI.visao)) UI.visao = 'studio';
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
  if (visao === 'painel') visao = 'studio'; // endereço antigo
  UI.visao = podeVer(visao) ? visao : 'studio';
  if (location.hash.slice(1) !== UI.visao) history.replaceState(null, '', `${location.pathname}${location.search}#${UI.visao}`);
  render();
}
function montarMenu() {
  $('#menu').innerHTML = MENU.map(([grupo, itens]) => {
    const vis = itens.filter(([k]) => podeVer(k));
    if (!vis.length) return '';
    return `${grupo ? `<li class="menu-grupo" aria-hidden="true">${esc(grupo)}</li>` : ''}${vis.map(([k, r]) => `<li><a href="#${k}" data-visao="${k}">${icone(k)}<span>${r}</span></a></li>`).join('')}`;
  }).join('');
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
  'registrar-recebimento': soDono((el) => formRecebimento(cliente(el.dataset.id))),
  'fechar-mes': soDono((el) => formFecharMes(cliente(el.dataset.id))),
  'novo-job': soDono((el) => formJob(el.dataset.cliente || '')),
  'lancar-job': soDono((el) => lancarJob(S.demandas.find((d) => d.id === el.dataset.id))),
  'sua-foto': () => abrirEditorFoto(),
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
  'pagamento-cliente': soDono((el) => formPagamentoCliente(cliente(el.dataset.id))),
  'marcar-pago': soDono(async (el) => {
    const l = S.lancamentos.find((x) => x.id === el.dataset.id);
    if (!l) return;
    const p = pendentes.get(`lancamentos:${l.id}`);
    const local = Object.assign({}, l, { status: 'pago', pagoEm: hojeISO() });
    trocarNoEstado('lancamentos', local);
    render();
    if ((await gravar('lancamentos', local, p ? p.antigo : l, { manterNaTela: true })).ok) toast(`${l.descricao} marcado como recebido.`);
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
  /* Studio */
  'editar-disponivel': soDono(() => abrirForm({
    titulo: 'Disponibilidade',
    valores: { disponivel: S.config.disponivel === false ? 'nao' : 'sim', vagasMes: S.config.vagasMes },
    campos: [
      { nome: 'disponivel', rotulo: 'Aceitando novos projetos?', tipo: 'select', opcoes: [['sim', 'Sim'], ['nao', 'Não, agenda fechada']] },
      { nome: 'vagasMes', rotulo: 'Vagas no mês', tipo: 'number', passo: '1' },
    ],
    aoSalvar: (v) => gravarConfigVarios({ disponivel: v.disponivel !== 'nao', vagasMes: v.vagasMes === null ? null : Math.round(v.vagasMes) }),
  })),
  'abrir-calculadora': soDono(() => { UI.calc = null; irPara('calculadora'); }),
  'abrir-orcamentos': soDono(() => irPara('orcamentos')),
  /* Calculadora */
  'calc-ler': soDono(() => {
    const texto = ($('#calc-texto') || {}).value || '';
    const ant = UI.calc || {};
    UI.calc = novaCalc(texto, { pedidoId: ant.pedidoId || '', clienteNome: ant.clienteNome || '' });
    if (!UI.calc.lido.qtd) toast('Não achei a quantidade de vídeos. Preencha em "O que faltou".', 'atencao');
    render();
  }),
  'calc-proposta': soDono((el) => {
    const c = UI.calc;
    const ops = calcularOpcoes({ qtd: c.qtd, complexidade: c.complexidade, urgente: c.urgente === 'sim', rodadas: c.rodadas ?? 2 });
    const o = ops[Number(el.dataset.opcao)];
    if (!o || o.indisponivel) return;
    const lido = c.lido;
    const ped = pedido(c.pedidoId);
    const nomeCli = lido.cliente || c.clienteNome || (ped ? ped.nome : '');
    const dados = {
      titulo: '', cliente: nomeCli, clienteId: ped && ped.clienteId ? ped.clienteId : clientePorNome(nomeCli), qtd: num(c.qtd), entrega: lido.entrega || 'vídeos editados',
      prazoDias: c.prazoDias ?? lido.prazoDias, valor: o.total, cidade: lido.cidade, rodadas: c.rodadas ?? lido.rodadas ?? 2,
    };
    dados.titulo = o.chave === 'avulso' ? `${num(c.qtd)} ${dados.entrega} (avulso)` : `${o.titulo}: ${num(c.qtd)} ${dados.entrega}`;
    UI.wiz = { passo: 2, briefing: c.texto, dados, pedidoId: c.pedidoId || '' };
    irPara('propostas');
  }),
  /* Propostas */
  'nova-proposta': soDono(() => { UI.wiz = { passo: 1, briefing: '', dados: null, pedidoId: '' }; UI.propSel = null; irPara('propostas'); }),
  'wiz-cancelar': () => { UI.wiz = null; render(); },
  'wiz-voltar': () => { UI.wiz.passo = 1; render(); },
  'wiz-entender': () => {
    const w = UI.wiz;
    w.briefing = ($('#wiz-briefing') || {}).value || w.briefing || '';
    if (!w.briefing.trim()) { toast('Escreva o job em uma frase.', 'atencao'); return; }
    const l = lerBriefing(w.briefing);
    const ped = pedido(w.pedidoId);
    const nomeCli = l.cliente || (ped ? ped.nome : '');
    w.dados = {
      titulo: '', cliente: nomeCli, clienteId: ped && ped.clienteId ? ped.clienteId : clientePorNome(nomeCli), qtd: l.qtd, entrega: l.entrega || 'vídeos editados',
      prazoDias: l.prazoDias, valor: l.valor, cidade: l.cidade, rodadas: l.rodadas ?? 2,
    };
    w.dados.titulo = tituloProposta(w.dados);
    w.passo = 2;
    render();
  },
  'wiz-gerar': soDono(async (el) => {
    const w = UI.wiz;
    const d = w.dados;
    if (!String(d.cliente || '').trim()) { toast('Diga o nome do cliente.', 'atencao'); $('#wz-cliente')?.focus(); return; }
    if (!num(d.qtd)) { toast('Diga quantos vídeos.', 'atencao'); $('#wz-qtd')?.focus(); return; }
    el.disabled = true;
    const obj = propostaDeConfere(d, { pedidoId: w.pedidoId || '', clienteId: d.clienteId || '' });
    const r = await gravar('propostas', obj, null);
    el.disabled = false;
    if (!r.ok) return;
    if (w.pedidoId) await mudarPedido(w.pedidoId, { propostaId: obj.id });
    UI.wiz = null; UI.propSel = obj.id; UI.rasc = null;
    toast('Proposta criada. Revise os blocos e envie.');
    render();
  }),
  'abrir-proposta': soDono((el) => { UI.wiz = null; UI.propSel = el.dataset.id; UI.rasc = null; irPara('propostas'); }),
  'prop-voltar': async () => {
    if (UI.rascSujo && !(await confirmar('Sair sem salvar as alterações desta proposta?', 'Sair sem salvar'))) return;
    UI.propSel = null; UI.rasc = null; UI.rascSujo = false; render();
  },
  'prop-salvar': soDono(async () => { await salvarRascunho(); render(); }),
  'pp-mais': (el) => {
    const r = UI.rasc; if (!r) return;
    const lista = getCaminho(r, el.dataset.lista);
    lista.push(el.dataset.lista === 'cronograma' ? { etapa: '', dias_uteis: 1, voce_faz: '' } : { qtd: 1, descricao: '', specs: '' });
    UI.rascSujo = true; render();
  },
  'pp-tirar': (el) => {
    const r = UI.rasc; if (!r) return;
    getCaminho(r, el.dataset.lista).splice(Number(el.dataset.i), 1);
    UI.rascSujo = true; render();
  },
  'prop-excluir': soDono(async () => {
    const p = proposta(UI.propSel); if (!p) return;
    if (!(await confirmar(`Excluir a proposta "${p.titulo}"? O link deixa de abrir para o cliente.`))) return;
    if (!(await apagar('propostas', p.id))) return;
    if (p.pedidoId && pedido(p.pedidoId)) await mudarPedido(p.pedidoId, { propostaId: '', status: 'novo' });
    UI.propSel = null; UI.rasc = null; UI.rascSujo = false; render();
  }),
  'prop-copiar': soDono(async () => {
    const p = UI.rascSujo ? await salvarRascunho({ silencioso: true }) : proposta(UI.propSel);
    if (!p) return;
    const link = linkProposta(p);
    if (!link) { toast('O banco ainda não gerou o link desta proposta. Clique em Atualizar e tente de novo.', 'atencao'); return; }
    UI.ultimoCopiado = link;
    const ok = await copiarTexto(link);
    toast(ok ? `Link copiado${p.status === 'rascunho' ? '. Ele só abre para o cliente depois de marcar como enviada.' : '.'}` : `Copie o link: ${link}`, ok ? '' : 'atencao');
    render();
  }),
  'prop-enviada': soDono(async () => {
    const p = UI.rascSujo ? await salvarRascunho({ silencioso: true }) : proposta(UI.propSel);
    if (p && (await marcarEnviada(p))) toast('Proposta marcada como enviada.');
    render();
  }),
  'prop-whatsapp': soDono(async () => {
    let p = UI.rascSujo ? await salvarRascunho({ silencioso: true }) : proposta(UI.propSel);
    if (!p) return;
    const link = linkProposta(p);
    if (!link) { toast('O banco ainda não gerou o link desta proposta. Clique em Atualizar e tente de novo.', 'atencao'); return; }
    const texto = `Oi${p.clienteNome ? `, ${p.clienteNome}` : ''}! Preparei a proposta com tudo o que conversamos: o que entra, o prazo e o investimento. É só abrir: ${link}`;
    const n = numeroWhats(p);
    /* Abre antes de gravar: o navegador só deixa abrir janela logo depois do clique. */
    window.open(`https://wa.me/${n}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
    p = await marcarEnviada(p);
    if (p) toast(n ? 'WhatsApp aberto e proposta marcada como enviada.' : 'WhatsApp aberto: escolha a conversa do cliente. Proposta marcada como enviada.');
    render();
  }),
  'prop-paga': soDono(() => { const p = proposta(UI.propSel); if (p) marcarPaga(p); }),
  /* Orçamentos */
  'ped-aba': (el) => { UI.pedAba = el.dataset.aba; render(); },
  'pedido-novo': soDono(() => formPedido()),
  'pedido-editar': soDono((el) => formPedido(pedido(el.dataset.id))),
  'pedido-calcular': soDono((el) => {
    const p = pedido(el.dataset.id); if (!p) return;
    UI.calc = novaCalc(p.mensagem, { pedidoId: p.id, clienteNome: p.nome });
    irPara('calculadora');
  }),
  'pedido-proposta': soDono((el) => {
    const p = pedido(el.dataset.id); if (!p) return;
    if (p.propostaId && proposta(p.propostaId)) { UI.wiz = null; UI.propSel = p.propostaId; UI.rasc = null; irPara('propostas'); return; }
    UI.wiz = { passo: 1, briefing: p.mensagem, dados: null, pedidoId: p.id }; UI.propSel = null;
    irPara('propostas');
  }),
  'pedido-fechado': soDono(async (el) => { if (await mudarPedido(el.dataset.id, { status: 'fechado' })) toast('Pedido fechado.'); render(); }),
  'pedido-perdido': soDono((el) => { const p = pedido(el.dataset.id); if (p) formPerdido(p); }),
  'pedido-reabrir': soDono(async (el) => {
    const p = pedido(el.dataset.id); if (!p) return;
    await mudarPedido(p.id, { status: p.propostaId ? 'proposta_enviada' : 'novo', motivoPerda: '' });
    render();
  }),
  /* Faturamento */
  'fat-pix': soDono(async () => { const ok = await copiarTexto(S.config.pixChave || ''); toast(ok ? 'Chave Pix copiada.' : `Chave Pix: ${S.config.pixChave}`); }),
  'fat-cobrar': soDono((el) => {
    const c = cliente(el.dataset.id); if (!c) return;
    const p = pacote(c.pacoteId); const venc = vencimentoPacote(c);
    let n = soDigitos(c.whatsapp); if (n && n.length <= 11) n = `55${n}`;
    const r = mensal(c) ? recebidoPacote(c) : null, dc = mensal(c) ? dataCobranca(c) : null;
    const texto = mensal(c)
      ? `Oi, ${c.nome}! ${r && r.falta > 0 ? `Fechamento do mês: ${fmtBRL(r.falta)} a receber` : `Mês em andamento: ${nVideos(entreguesCiclo(c))} entregues`}${dc ? `, cobrança dia ${fmtData(dc)}` : ''}.${S.config.pixChave ? ` Pix: ${S.config.pixChave}` : ''}`
      : `Oi, ${c.nome}! ${p ? `Seu ${p.nome} (${fmtBRL(p.valor)})` : 'Seu pacote'}${venc ? ` vence em ${fmtData(venc)}` : ' está para renovar'}.${S.config.pixChave ? ` Pix à vista: ${S.config.pixChave}` : ''}`;
    window.open(`https://wa.me/${n}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  }),
};
function clientePorNome(nome) {
  const n = String(nome || '').trim().toLowerCase();
  const c = n && S.clientes.find((x) => x.nome.trim().toLowerCase() === n);
  return c ? c.id : '';
}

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
    if (el.dataset.ui === 'clienteBusca') { UI.clienteBusca = el.value; render(); return; }
    /* Telas de venda: guarda o que foi digitado sem redesenhar (o tempo real não apaga nada). */
    if (el.dataset.wiz && UI.wiz) { UI.wiz[el.dataset.wiz] = el.value; return; }
    if (el.dataset.wizD && UI.wiz && UI.wiz.dados) {
      const k = el.dataset.wizD;
      UI.wiz.dados[k] = ['qtd', 'prazoDias', 'valor', 'rodadas'].includes(k) ? (el.value === '' ? null : num(el.value.replace(',', '.'))) : el.value;
      return;
    }
    if (el.dataset.pp && UI.rasc) { setCaminho(UI.rasc, el.dataset.pp, valorCampoPP(el)); UI.rascSujo = true; return; }
    if (el.dataset.calc === 'texto' && UI.calc) { UI.calc.texto = el.value; }
  });
  main.addEventListener('submit', async (e) => {
    if (e.target.id === 'form-config') { e.preventDefault(); if (ehDono()) await salvarConfiguracoes(e.target); }
  });
  main.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.dataset.wizD || el.dataset.wiz || el.dataset.pp) return; // já guardado no input
    if (el.dataset.calc && UI.calc) {
      const k = el.dataset.calc;
      if (k === 'texto') return;
      UI.calc[k] = ['qtd', 'rodadas'].includes(k) ? (el.value === '' ? null : Math.round(num(el.value))) : el.value;
      render();
      return;
    }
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

  /* Arrastar e soltar (demandas) */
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
    if (tipo === 'demanda') await moverDemanda(S.demandas.find((d) => d.id === id), col.dataset.coluna);
  });

  /* Topo: atualizar, reenviar pendentes, sair */
  $('#btn-atualizar').addEventListener('click', atualizarAgora);
  $('#btn-sair').addEventListener('click', sair);
  /* Sua foto: dono e editor trocam a própria foto. */
  $('#usuario-foto').addEventListener('click', abrirEditorFoto);
  $('#arquivo-foto').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; carregarFotoEditor(f); });
  ligarEditorFoto();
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
  let { data: perfil, error } = await sb.from('perfis').select('nome,papel,foto_url').eq('user_id', sessao.user.id).maybeSingle();
  /* Banco ainda sem a coluna foto_url (schema antigo): entra sem a foto. */
  if (error && /foto_url/.test(String(error.message || ''))) ({ data: perfil, error } = await sb.from('perfis').select('nome,papel').eq('user_id', sessao.user.id).maybeSingle());
  if (error || !perfil) {
    await sb.auth.signOut();
    mostrarTela('login', error ? `Não foi possível ler seu perfil: ${msgErro(error)}` : 'Seu usuário ainda não tem acesso ao hub. Fale com o Jefferson.');
    return;
  }
  EU = { id: sessao.user.id, email: sessao.user.email, nome: perfil.nome, papel: perfil.papel, fotoUrl: perfil.foto_url || '' };
  pintarUsuario();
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
  pintarUsuario(); // o dono sem foto própria usa a da capa (config), que só chega na carga
  ligarAoVivo();
  irPara(location.hash.slice(1) || 'studio');
  if (avisosBanco.size) toast(`O banco ainda não tem: ${[...avisosBanco].join(', ')}. Rode o schema atualizado no Supabase.`, 'atencao');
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
