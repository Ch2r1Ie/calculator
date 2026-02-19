'use strict';

// ─── State ───────────────────────────────────────────────────────────────────
let state = {
  current: '0',
  operand: null,
  operator: null,
  waitingForOperand: false,
  expression: '',
  angleMode: 'DEG', // DEG | RAD
};

let history = [];

// ─── DOM refs ─────────────────────────────────────────────────────────────────
const elResult      = document.getElementById('result');
const elExpr        = document.getElementById('expression');
const elAngleMode   = document.getElementById('angleMode');
const elHistoryPanel= document.getElementById('historyPanel');
const elHistoryList = document.getElementById('historyList');
const elHistoryToggle = document.getElementById('historyToggle');
const elSciToggle   = document.getElementById('sciToggle');
const elSciPanel    = document.getElementById('sciPanel');
const elAngleModeBtn= document.getElementById('angleModeBtn');
const elClearBtn    = document.getElementById('clearBtn');

// ─── Display ──────────────────────────────────────────────────────────────────
function updateDisplay() {
  elResult.textContent = state.current;
  elExpr.textContent   = state.expression || '\u00a0';

  elResult.classList.toggle('error', state.current === 'Error');

  const len = state.current.replace(/[-.]/, '').length;
  elResult.classList.remove('sm', 'xs', 'xxs');
  if (len > 12) elResult.classList.add('xxs');
  else if (len > 9) elResult.classList.add('xs');
  else if (len > 7) elResult.classList.add('sm');

  // AC vs C
  elClearBtn.textContent =
    (state.current !== '0' || state.operand !== null || state.expression !== '') ? 'C' : 'AC';

  // Angle mode badge (only in sci mode)
  if (elSciPanel.classList.contains('visible')) {
    elAngleMode.textContent = state.angleMode;
    elAngleMode.classList.add('visible');
  } else {
    elAngleMode.classList.remove('visible');
  }

}

// ─── Core operations ──────────────────────────────────────────────────────────
function inputDigit(d) {
  if (state.current === 'Error') return;
  if (state.waitingForOperand) {
    state.current = d;
    state.waitingForOperand = false;
  } else {
    if (state.current.replace(/[-.]/, '').length >= 15) return;
    state.current = (state.current === '0') ? d : state.current + d;
  }
}

function inputDecimal() {
  if (state.waitingForOperand) {
    state.current = '0.';
    state.waitingForOperand = false;
    return;
  }
  if (!state.current.includes('.')) state.current += '.';
}

function handleBackspace() {
  if (state.waitingForOperand || state.current === 'Error') return;
  state.current = state.current.length > 1 ? state.current.slice(0, -1) : '0';
}

function handleSign() {
  if (state.current === '0' || state.current === 'Error') return;
  state.current = state.current.startsWith('-')
    ? state.current.slice(1)
    : '-' + state.current;
}

function handlePercent() {
  const val = parseFloat(state.current);
  if (isNaN(val)) return;
  // If mid-operation, interpret as % of operand; otherwise just /100
  if (state.operand !== null) {
    state.current = fmt(state.operand * val / 100);
  } else {
    state.current = fmt(val / 100);
  }
}

function handleOperator(op) {
  if (state.current === 'Error') return;
  const val = parseFloat(state.current);

  if (state.operator && state.waitingForOperand) {
    // Change pending operator without calculating
    state.operator = op;
    state.expression = `${fmtNum(state.operand)} ${opSym(op)}`;
    highlightOp(op);
    return;
  }

  if (state.operand !== null && state.operator) {
    const result = calculate(state.operand, val, state.operator);
    state.current = fmt(result);
    state.operand = (result === 'Error') ? null : result;
  } else {
    state.operand = val;
  }

  state.expression = `${state.current} ${opSym(op)}`;
  state.operator = op;
  state.waitingForOperand = true;
  highlightOp(op);
}

function handleEquals() {
  if (!state.operator || state.waitingForOperand) return;
  if (state.current === 'Error') return;

  const val = parseFloat(state.current);
  const result = calculate(state.operand, val, state.operator);
  const exprStr = `${fmtNum(state.operand)} ${opSym(state.operator)} ${fmtNum(val)} =`;

  addHistory(exprStr, fmt(result));

  state.expression = exprStr;
  state.current = fmt(result);
  state.operand = null;
  state.operator = null;
  state.waitingForOperand = true;
  clearHighlight();
}

function calculate(a, b, op) {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return b !== 0 ? a / b : 'Error';
    case '^': return Math.pow(a, b);
  }
  return b;
}

function handleClear() {
  // First press clears current entry; AC resets everything
  if (elClearBtn.textContent === 'C') {
    state.current = '0';
    if (state.waitingForOperand) {
      // Already committed operand — full reset
      state = { ...state, current: '0', operand: null, operator: null, waitingForOperand: false, expression: '' };
      clearHighlight();
    }
  } else {
    state = { ...state, current: '0', operand: null, operator: null, waitingForOperand: false, expression: '' };
    clearHighlight();
  }
}

// ─── Scientific functions ─────────────────────────────────────────────────────
function handleSci(fn) {
  if (state.current === 'Error') return;
  const raw = parseFloat(state.current);
  let result, label;

  const toRad = (v) => state.angleMode === 'DEG' ? v * Math.PI / 180 : v;

  switch (fn) {
    case 'sin':
      result = Math.sin(toRad(raw));
      label = `sin(${state.current})`;
      break;
    case 'cos':
      result = Math.cos(toRad(raw));
      label = `cos(${state.current})`;
      break;
    case 'tan':
      result = Math.tan(toRad(raw));
      label = `tan(${state.current})`;
      break;
    case 'sqrt':
      result = raw >= 0 ? Math.sqrt(raw) : 'Error';
      label = `√(${state.current})`;
      break;
    case 'square':
      result = raw * raw;
      label = `(${state.current})²`;
      break;
    case 'pow':
      // Enter power-entry mode (like pressing xʸ)
      state.operand = raw;
      state.operator = '^';
      state.expression = `${state.current} ^`;
      state.waitingForOperand = true;
      highlightSci(fn);
      return;
    case 'log':
      result = raw > 0 ? Math.log10(raw) : 'Error';
      label = `log(${state.current})`;
      break;
    case 'ln':
      result = raw > 0 ? Math.log(raw) : 'Error';
      label = `ln(${state.current})`;
      break;
    case 'reciprocal':
      result = raw !== 0 ? 1 / raw : 'Error';
      label = `1/(${state.current})`;
      break;
    case 'pi':
      state.current = String(Math.PI);
      state.expression = 'π';
      state.waitingForOperand = false;
      return;
    case 'euler':
      state.current = String(Math.E);
      state.expression = 'e';
      state.waitingForOperand = false;
      return;
    default:
      return;
  }

  state.expression = label;
  state.current = fmt(result);
  state.waitingForOperand = true;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmt(val) {
  if (val === 'Error') return 'Error';
  if (typeof val !== 'number' || !isFinite(val)) return 'Error';
  const r = parseFloat(val.toPrecision(12));
  return String(r);
}

function fmtNum(n) {
  if (n === null || n === undefined) return '';
  return String(parseFloat(n.toPrecision(10)));
}

function opSym(op) {
  return { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^' }[op] || op;
}

function highlightOp(op) {
  clearHighlight();
  document.querySelectorAll('[data-action="op"]').forEach(b => {
    if (b.dataset.value === op) b.classList.add('active');
  });
}

function highlightSci(fn) {
  document.querySelectorAll('[data-action="sci"]').forEach(b => {
    b.classList.toggle('active', b.dataset.value === fn);
  });
}

function clearHighlight() {
  document.querySelectorAll('[data-action="op"], [data-action="sci"]').forEach(b => {
    b.classList.remove('active');
  });
}

// ─── History ──────────────────────────────────────────────────────────────────
function addHistory(expr, result) {
  if (result === 'Error') return;
  history.unshift({ expr, result });
  if (history.length > 30) history.pop();
  renderHistory();
}

function renderHistory() {
  if (!history.length) {
    elHistoryList.innerHTML = '<p class="history-empty">No history yet</p>';
    return;
  }
  elHistoryList.innerHTML = history
    .map((item, i) => `
      <div class="history-item" data-index="${i}">
        <div class="history-expr">${item.expr}</div>
        <div class="history-result">${item.result}</div>
      </div>`)
    .join('');
}

elHistoryList.addEventListener('click', e => {
  const item = e.target.closest('.history-item');
  if (!item) return;
  const { result } = history[+item.dataset.index];
  state.current = result;
  state.waitingForOperand = false;
  updateDisplay();
});

document.getElementById('clearHistory').addEventListener('click', () => {
  history = [];
  renderHistory();
});

// ─── Panel toggles ────────────────────────────────────────────────────────────
elHistoryToggle.addEventListener('click', () => {
  elHistoryToggle.classList.toggle('active');
  elHistoryPanel.classList.toggle('open');
});

elSciToggle.addEventListener('click', () => {
  elSciToggle.classList.toggle('active');
  elSciPanel.classList.toggle('visible');
  updateDisplay(); // refresh angle badge
});

elAngleModeBtn.addEventListener('click', () => {
  state.angleMode = state.angleMode === 'DEG' ? 'RAD' : 'DEG';
  elAngleModeBtn.textContent = state.angleMode;
  elAngleModeBtn.classList.toggle('active', state.angleMode === 'RAD');
  updateDisplay();
});

// ─── Button dispatch ──────────────────────────────────────────────────────────
function dispatch(btn) {
  const { action, value } = btn.dataset;

  // Allow clear always; block other ops on Error
  if (state.current === 'Error' && action !== 'clear') {
    if (action === 'digit' || action === 'decimal') {
      handleClear();
    } else {
      return;
    }
  }

  switch (action) {
    case 'digit':    inputDigit(value); break;
    case 'decimal':  inputDecimal(); break;
    case 'op':       handleOperator(value); break;
    case 'equals':   handleEquals(); break;
    case 'clear':    handleClear(); break;
    case 'sign':     handleSign(); break;
    case 'backspace':handleBackspace(); break;
    case 'sci':      handleSci(value); break;
  }

  updateDisplay();
}

document.querySelector('.buttons').addEventListener('click', e => {
  const btn = e.target.closest('.btn');
  if (btn) dispatch(btn);
});

elSciPanel.addEventListener('click', e => {
  const btn = e.target.closest('.btn');
  if (btn) dispatch(btn);
});

// ─── Keyboard ─────────────────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  const key = e.key;

  if (key >= '0' && key <= '9') { inputDigit(key); }
  else if (key === '.')         { inputDecimal(); }
  else if (key === '+')         { handleOperator('+'); }
  else if (key === '-')         { handleOperator('-'); }
  else if (key === '*')         { handleOperator('*'); }
  else if (key === '/')         { e.preventDefault(); handleOperator('/'); }
  else if (key === '^')         { handleSci('pow'); }
  else if (key === '%')         { handlePercent(); }
  else if (key === 'Enter' || key === '=') { handleEquals(); }
  else if (key === 'Escape')    { handleClear(); }
  else if (key === 'Backspace') { handleBackspace(); }
  else return;

  updateDisplay();
});

// ─── Init ─────────────────────────────────────────────────────────────────────
renderHistory();
updateDisplay();
