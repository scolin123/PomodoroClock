// =================== POMODORO ===================
const MODES = {
  focus:  { label: 'Focus Session',  mins: 25 },
  short:  { label: 'Short Break',    mins: 5  },
  long:   { label: 'Long Break',     mins: 15 },
};

let currentMode = 'focus';
let totalSecs = 25 * 60;
let remaining = totalSecs;
let running = false;
let interval = null;
let pomSessions = 0;
const CIRCUMFERENCE = 2 * Math.PI * 82; // ~515

function setMode(mode) {
  currentMode = mode;
  document.querySelectorAll('.mode-btn').forEach((b, i) => {
    b.classList.toggle('active', ['focus','short','long'][i] === mode);
  });
  document.getElementById('modeLabel').textContent = MODES[mode].label;
  resetTimer();
}

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
}

function updateRing() {
  const pct = remaining / totalSecs;
  const offset = CIRCUMFERENCE * (1 - pct);
  document.getElementById('progressRing').style.strokeDashoffset = offset;
}

function updateDisplay() {
  document.getElementById('timerDisplay').textContent = formatTime(remaining);
  updateRing();
}

function toggleTimer() {
  if (running) {
    clearInterval(interval);
    running = false;
    document.getElementById('startBtn').textContent = 'RESUME';
  } else {
    running = true;
    document.getElementById('startBtn').textContent = 'PAUSE';
    interval = setInterval(() => {
      remaining--;
      updateDisplay();
      if (remaining <= 0) {
        clearInterval(interval);
        running = false;
        document.getElementById('startBtn').textContent = 'START';
        if (currentMode === 'focus') {
          pomSessions++;
          document.getElementById('pomCount').textContent = `🍅 ${pomSessions} session${pomSessions!==1?'s':''} completed`;
        }
        showNotif(currentMode === 'focus' ? '🍅 Focus session done! Take a break.' : '⚡ Break over. Back to work!');
        remaining = 0;
        updateDisplay();
      }
    }, 1000);
  }
}

function resetTimer() {
  clearInterval(interval);
  running = false;
  totalSecs = MODES[currentMode].mins * 60;
  remaining = totalSecs;
  document.getElementById('startBtn').textContent = 'START';
  updateDisplay();
}

updateDisplay();

// =================== TODO ===================
let todos = [];
let filter = 'all';
let nextId = 0;

function addTodo() {
  const input = document.getElementById('todoInput');
  const text = input.value.trim();
  if (!text) return;
  todos.push({ id: nextId++, text, done: false });
  input.value = '';
  renderTodos();
}

function toggleTodo(id) {
  const t = todos.find(t => t.id === id);
  if (t) t.done = !t.done;
  renderTodos();
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  renderTodos();
}

function clearDone() {
  todos = todos.filter(t => !t.done);
  renderTodos();
}

function setFilter(f, btn) {
  filter = f;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderTodos();
}

function todoItemHTML(t) {
  return `
    <li class="todo-item">
      <div class="todo-check ${t.done ? 'done' : ''}" onclick="toggleTodo(${t.id})"></div>
      <span class="todo-text ${t.done ? 'done' : ''}">${escHtml(t.text)}</span>
      <button class="todo-delete" onclick="deleteTodo(${t.id})">×</button>
    </li>
  `;
}

function renderTodos() {
  const list = document.getElementById('todoList');
  const activeTodos = todos.filter(t => !t.done);
  const doneTodos = todos.filter(t => t.done);

  if (filter === 'active') {
    list.innerHTML = activeTodos.length
      ? activeTodos.map(todoItemHTML).join('')
      : '<li class="todo-empty">No active tasks</li>';
  } else if (filter === 'done') {
    list.innerHTML = doneTodos.length
      ? doneTodos.map(todoItemHTML).join('')
      : '<li class="todo-empty">No completed tasks</li>';
  } else {
    // 'all' view: active first, then divider + completed
    let html = activeTodos.map(todoItemHTML).join('');
    if (doneTodos.length > 0) {
      html += `
        <li class="todo-divider">
          <span class="todo-divider-label">Completed (${doneTodos.length})</span>
        </li>
        ${doneTodos.map(todoItemHTML).join('')}
      `;
    }
    list.innerHTML = html || '<li class="todo-empty">No tasks yet — add one above!</li>';
  }

  document.getElementById('todoCount').textContent = `${activeTodos.length} item${activeTodos.length !== 1 ? 's' : ''} left`;
}

function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

renderTodos();

// =================== CALCULATOR ===================
let calcExpr = '';
let calcResult = '0';
let justEvaled = false;

function calcInput(v) {
  const ops = ['+','-','*','/'];
  if (justEvaled && !ops.includes(v)) {
    calcExpr = '';
    calcResult = '0';
    justEvaled = false;
  }
  if (justEvaled && ops.includes(v)) {
    calcExpr = calcResult;
    justEvaled = false;
  }

  // Prevent multiple operators
  if (ops.includes(v) && calcExpr.length > 0 && ops.includes(calcExpr.slice(-1))) {
    calcExpr = calcExpr.slice(0, -1);
  }
  // Prevent multiple dots in same number
  if (v === '.') {
    const parts = calcExpr.split(/[\+\-\*\/]/);
    if (parts[parts.length-1].includes('.')) return;
  }

  calcExpr += v;
  updateCalcDisplay();
}

function calcClear() {
  calcExpr = '';
  calcResult = '0';
  justEvaled = false;
  updateCalcDisplay();
}

function calcDel() {
  if (justEvaled) { calcClear(); return; }
  calcExpr = calcExpr.slice(0, -1);
  updateCalcDisplay();
}

function calcPercent() {
  try {
    const val = parseFloat(calcExpr);
    if (!isNaN(val)) { calcExpr = String(val / 100); updateCalcDisplay(); }
  } catch {}
}

function calcEquals() {
  if (!calcExpr) return;
  try {
    const result = new Function('return (' + calcExpr + ')')();
    if (result === undefined || !isFinite(result)) {
      calcResult = 'Error';
    } else {
      calcResult = parseFloat(result.toFixed(10)).toString();
    }
    document.getElementById('calcExpr').textContent = calcExpr + ' =';
    document.getElementById('calcVal').textContent = calcResult;
    justEvaled = true;
    calcExpr = calcResult;
  } catch {
    calcResult = 'Error';
    document.getElementById('calcVal').textContent = 'Error';
    calcExpr = '';
  }
}

function updateCalcDisplay() {
  const expr = document.getElementById('calcExpr');
  const val = document.getElementById('calcVal');
  if (!justEvaled) {
    const display = calcExpr.replace(/\*/g,'×').replace(/\//g,'÷');
    val.textContent = display || '0';
    expr.textContent = '';
  }
}

// Keyboard support for calculator
document.addEventListener('keydown', e => {
  if ('0123456789'.includes(e.key)) calcInput(e.key);
  else if (['+','-','*','/'].includes(e.key)) calcInput(e.key);
  else if (e.key === 'Enter' || e.key === '=') calcEquals();
  else if (e.key === 'Backspace') calcDel();
  else if (e.key === 'Escape') calcClear();
  else if (e.key === '.') calcInput('.');
});

// =================== NOTIFICATION ===================
let notifTimeout;
function showNotif(msg) {
  const n = document.getElementById('notif');
  n.textContent = msg;
  n.classList.add('show');
  clearTimeout(notifTimeout);
  notifTimeout = setTimeout(() => n.classList.remove('show'), 4000);
}