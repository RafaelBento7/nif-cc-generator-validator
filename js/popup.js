/* ------------------------------------------------------------------ */
/* Algorithm helpers                                                   */
/* ------------------------------------------------------------------ */

const NIF_TYPES = {
  '1': 'Pessoa singular', '2': 'Pessoa singular', '3': 'Pessoa singular',
  '45': 'Pessoa singular não residente',
  '5': 'Pessoa colectiva', '6': 'Pessoa colectiva pública',
  '70': 'Herança indivisa', '71': 'Não residente colectivo',
  '72': 'Fundo de investimento', '74': 'Herança indivisa', '75': 'Herança indivisa',
  '77': 'Atribuição oficiosa de NIF', '78': 'Não residente (atribuição oficiosa)',
  '79': 'Regime excecional', '8': 'Empresário em nome individual',
  '90': 'Condomínio / Sociedade irregular', '91': 'Condomínio / Sociedade irregular',
  '98': 'Não residente sem estab. estável',
  '99': 'Sociedade civil sem personalidade jurídica',
};

function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randLetter() { return String.fromCharCode(65 + randInt(0, 25)); }

function nifType(digits) {
  const two = digits.slice(0, 2);
  if (NIF_TYPES[two]) return { prefix: two, label: NIF_TYPES[two] };
  const one = digits.slice(0, 1);
  if (NIF_TYPES[one]) return { prefix: one, label: NIF_TYPES[one] };
  return null;
}

function nifCheckDigit(first8) {
  let sum = 0;
  for (let i = 0; i < 8; i++) sum += Number(first8[i]) * (9 - i);
  const c = 11 - (sum % 11);
  return c >= 10 ? 0 : c;
}

function ccLuhnSum(str) {
  let sum = 0, second = false;
  for (let i = str.length - 1; i >= 0; i--) {
    const c = str[i];
    let val = c >= '0' && c <= '9' ? c.charCodeAt(0) - 48 : c.charCodeAt(0) - 55;
    if (second) { val *= 2; if (val > 9) val -= 9; }
    sum += val;
    second = !second;
  }
  return sum;
}

/* ------------------------------------------------------------------ */
/* UI helpers                                                          */
/* ------------------------------------------------------------------ */

const $ = (id) => document.getElementById(id);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

async function copyText(text, btn) {
  try { await navigator.clipboard.writeText(text); } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
  }
  const orig = btn.textContent;
  btn.textContent = 'Copiado ✓'; btn.classList.add('copied');
  setTimeout(() => { btn.textContent = orig; btn.classList.remove('copied'); }, 1200);
}

function showFeedback(el, ok, msg) {
  el.hidden = false;
  el.className = `feedback ${ok ? 'ok' : 'err'}`;
  el.textContent = msg;
}

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    document.querySelectorAll('.tab').forEach((t) => {
      t.classList.toggle('is-active', t === tab);
      t.setAttribute('aria-selected', String(t === tab));
    });
    document.querySelectorAll('.panel').forEach((p) => {
      p.classList.toggle('is-active', p.dataset.panel === target);
    });
  });
});

/* ------------------------------------------------------------------ */
/* NIF / NIPC                                                          */
/* ------------------------------------------------------------------ */

// value='' means "Aleatório" — pick any prefix from ALL_PREFIXES.
// value='XX' generates a NIF starting with that prefix.
const NIF_OPTIONS = [
  { value: '',   label: 'Aleatório' },
  { value: '1',  label: 'Pessoa singular - 1' },
  { value: '2',  label: 'Pessoa singular - 2' },
  { value: '3',  label: 'Pessoa singular - 3' },
  { value: '45', label: 'Não residente - 45' },
  { value: '5',  label: 'Pessoa colectiva - 5' },
  { value: '6',  label: 'Pessoa colectiva pública - 6' },
  { value: '70', label: 'Herança indivisa - 70' },
  { value: '71', label: 'Não residente colectivo - 71' },
  { value: '72', label: 'Fundo de investimento - 72' },
  { value: '74', label: 'Herança indivisa - 74' },
  { value: '75', label: 'Herança indivisa - 75' },
  { value: '77', label: 'Atribuição oficiosa - 77' },
  { value: '78', label: 'Não residente (atrib. of.) - 78' },
  { value: '79', label: 'Regime excecional - 79' },
  { value: '8',  label: 'Empresário em nome individual - 8' },
  { value: '90', label: 'Condomínio / Soc. irregular - 90' },
  { value: '91', label: 'Condomínio / Soc. irregular - 91' },
  { value: '98', label: 'Não residente (sem estab.) - 98' },
  { value: '99', label: 'Sociedade civil - 99' },
];

const ALL_PREFIXES = NIF_OPTIONS.filter((o) => o.value).map((o) => o.value);

const nifTypeSelect = $('nif-type');
NIF_OPTIONS.forEach(({ value, label }) => {
  nifTypeSelect.appendChild(Object.assign(document.createElement('option'), { value, textContent: label }));
});

let nifCurrent = '';

function generateNIF() {
  const prefix = nifTypeSelect.value || pick(ALL_PREFIXES);
  const out = String(prefix).split('');
  while (out.length < 8) out.push(String(randInt(0, 9)));
  const first8 = out.join('');
  nifCurrent = first8 + nifCheckDigit(first8);
  $('nif-value').textContent = nifCurrent.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
  $('nif-result').hidden = false;
}

function validateNIF() {
  const v = $('nif-input').value.replace(/\s/g, '');
  if (!v) { showFeedback($('nif-feedback'), false, 'Insere um número para validar.'); return; }
  if (!/^\d{9}$/.test(v)) { showFeedback($('nif-feedback'), false, '✗ Inválido — Deve conter exatamente 9 dígitos'); return; }
  const type = nifType(v);
  if (!type) { showFeedback($('nif-feedback'), false, '✗ Inválido — Prefixo não reconhecido'); return; }
  if (nifCheckDigit(v.slice(0, 8)) !== Number(v[8])) { showFeedback($('nif-feedback'), false, '✗ Inválido — Dígito de controlo inválido'); return; }
  showFeedback($('nif-feedback'), true, `✓ Válido — ${type.label}`);
}

$('nif-generate').addEventListener('click', generateNIF);
$('nif-copy').addEventListener('click', () => copyText(nifCurrent, $('nif-copy')));
$('nif-validate').addEventListener('click', validateNIF);
$('nif-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') validateNIF(); });

/* ------------------------------------------------------------------ */
/* CC                                                                  */
/* ------------------------------------------------------------------ */

let ccCurrent = '';

function generateCC() {
  let s = '';
  for (let i = 0; i < 9; i++) s += randInt(0, 9);
  s += randLetter() + randLetter();
  const check = (10 - (ccLuhnSum(s + '0') % 10)) % 10;
  ccCurrent = s + check;
  const v = ccCurrent;
  $('cc-value').textContent = `${v.slice(0, 8)} ${v.slice(8, 9)} ${v.slice(9)}`;
  $('cc-result').hidden = false;
}

function validateCC() {
  const v = $('cc-input').value.replace(/\s/g, '').toUpperCase();
  if (!v) { showFeedback($('cc-feedback'), false, 'Insere um número para validar.'); return; }
  if (!/^\d{9}[A-Z]{2}\d$/.test(v)) { showFeedback($('cc-feedback'), false, '✗ Inválido — Formato inválido (ex.: 12345678 9 ZX6)'); return; }
  if (ccLuhnSum(v) % 10 !== 0) { showFeedback($('cc-feedback'), false, '✗ Inválido — Dígito de controlo inválido'); return; }
  showFeedback($('cc-feedback'), true, `✓ Válido — ${v.slice(0, 8)} ${v.slice(8, 9)} ${v.slice(9)}`);
}

$('cc-generate').addEventListener('click', generateCC);
$('cc-copy').addEventListener('click', () => copyText(ccCurrent, $('cc-copy')));
$('cc-validate').addEventListener('click', validateCC);
$('cc-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') validateCC(); });
