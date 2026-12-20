const STORAGE_KEY = 'studyquest_state_v1';
const XP_PER_QUEST = 20;
const XP_PER_LEVEL = 100;

const ACHIEVEMENTS = [
  { id: 'first_quest', icon: '🎯', title: 'First Quest', desc: 'Complete 1 quest', check: s => s.completedCount >= 1 },
  { id: 'getting_started', icon: '⚡', title: 'Getting Started', desc: 'Complete 5 quests', check: s => s.completedCount >= 5 },
  { id: 'dedicated', icon: '🏆', title: 'Dedicated', desc: 'Complete 10 quests', check: s => s.completedCount >= 10 },
  { id: 'consistency_king', icon: '🔥', title: 'Consistency King', desc: '7-day study streak', check: s => s.bestStreak >= 7 },
  { id: 'focus_master', icon: '⏱️', title: 'Focus Master', desc: '5 Pomodoro sessions', check: s => s.pomodorosCompleted >= 5 }
];

function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

function defaultState() {
  return {
    quests: [],
    xp: 0,
    completedCount: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    pomodorosCompleted: 0,
    activityLog: {} // { 'YYYY-MM-DD': count }
  };
}

let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultState(), ...JSON.parse(raw) } : defaultState();
  } catch {
    return defaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

// Streak Calculation
function updateStreakOnComplete() {
  const today = getTodayStr();
  if (state.lastCompletedDate === today) return;

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  if (state.lastCompletedDate === yesterdayStr) {
    state.currentStreak += 1;
  } else {
    state.currentStreak = 1;
  }

  state.lastCompletedDate = today;
  if (state.currentStreak > state.bestStreak) {
    state.bestStreak = state.currentStreak;
  }
}

// Quest Form Handling
const questForm = document.getElementById('quest-form');
const editIdInput = document.getElementById('edit-quest-id');
const titleInput = document.getElementById('quest-title');
const subjectInput = document.getElementById('quest-subject');
const descInput = document.getElementById('quest-desc');
const priorityInput = document.getElementById('quest-priority');
const deadlineInput = document.getElementById('quest-deadline');
const submitBtn = document.getElementById('quest-submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

questForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  const subject = subjectInput.value.trim();
  if (!title || !subject) return;

  const editId = editIdInput.value;
  if (editId) {
    const q = state.quests.find(item => item.id === editId);
    if (q) {
      q.title = title;
      q.subject = subject;
      q.description = descInput.value.trim();
      q.priority = priorityInput.value;
      q.deadline = deadlineInput.value;
      showToast('Quest updated.');
    }
    resetForm();
  } else {
    state.quests.unshift({
      id: Date.now().toString(),
      title,
      subject,
      description: descInput.value.trim(),
      priority: priorityInput.value,
      deadline: deadlineInput.value,
      completed: false,
      xpAwarded: false
    });
    questForm.reset();
    priorityInput.value = 'Medium';
    showToast('New quest added!');
  }

  saveState();
  render();
});

function resetForm() {
  editIdInput.value = '';
  questForm.reset();
  priorityInput.value = 'Medium';
  submitBtn.textContent = 'Add Quest (+20 XP)';
  cancelEditBtn.classList.add('hidden');
}

cancelEditBtn.addEventListener('click', resetForm);

// Quest Actions
function toggleQuest(id) {
  const q = state.quests.find(item => item.id === id);
  if (!q) return;

  q.completed = !q.completed;

  if (q.completed && !q.xpAwarded) {
    q.xpAwarded = true;
    const prevLevel = Math.floor(state.xp / XP_PER_LEVEL) + 1;
    state.xp += XP_PER_QUEST;
    state.completedCount += 1;

    const today = getTodayStr();
    state.activityLog[today] = (state.activityLog[today] || 0) + 1;
    updateStreakOnComplete();

    const newLevel = Math.floor(state.xp / XP_PER_LEVEL) + 1;
    if (newLevel > prevLevel) {
      showToast(`Level Up! You reached Level ${newLevel}!`);
    } else {
      showToast(`Quest complete! +${XP_PER_QUEST} XP earned.`);
    }
  }

  saveState();
  render();
}

function editQuest(id) {
  const q = state.quests.find(item => item.id === id);
  if (!q) return;
  editIdInput.value = q.id;
  titleInput.value = q.title;
  subjectInput.value = q.subject;
  descInput.value = q.description;
  priorityInput.value = q.priority;
  deadlineInput.value = q.deadline;
  submitBtn.textContent = 'Save Changes';
  cancelEditBtn.classList.remove('hidden');
  titleInput.focus();
}

function deleteQuest(id) {
  state.quests = state.quests.filter(item => item.id !== id);
  saveState();
  render();
  showToast('Quest deleted.');
}

// Filters
const filterStatus = document.getElementById('filter-status');
const filterSubject = document.getElementById('filter-subject');
filterStatus.addEventListener('change', render);
filterSubject.addEventListener('change', render);

function updateSubjectFilterOptions() {
  const current = filterSubject.value;
  const subjects = [...new Set(state.quests.map(q => q.subject))].sort();
  filterSubject.innerHTML = '<option value="all">All Subjects</option>' +
    subjects.map(s => `<option value="${s}">${s}</option>`).join('');
  if (subjects.includes(current)) filterSubject.value = current;
}

// Rendering
function render() {
  const level = Math.floor(state.xp / XP_PER_LEVEL) + 1;
  const xpInLevel = state.xp % XP_PER_LEVEL;

  document.getElementById('sidebar-level').textContent = `LVL ${level}`;
  document.getElementById('sidebar-streak').textContent = `${state.currentStreak} days`;
  document.getElementById('hero-title').textContent = `Level ${level} Scholar`;
  document.getElementById('level-pill').textContent = `LVL ${level}`;
  document.getElementById('xp-text').textContent = `${xpInLevel} / ${XP_PER_LEVEL} XP to next level`;
  document.getElementById('total-xp-text').textContent = `Total: ${state.xp} XP`;
  document.getElementById('xp-bar').style.width = `${(xpInLevel / XP_PER_LEVEL) * 100}%`;

  document.getElementById('stat-completed').textContent = state.completedCount;
  document.getElementById('stat-streak').textContent = state.currentStreak;
  document.getElementById('stat-best-streak').textContent = state.bestStreak;
  document.getElementById('stat-pomodoros').textContent = state.pomodorosCompleted;

  const unlockedCount = ACHIEVEMENTS.filter(a => a.check(state)).length;
  document.getElementById('stat-badges').textContent = `${unlockedCount} / ${ACHIEVEMENTS.length}`;

  updateSubjectFilterOptions();
  renderQuestList();
  renderWeekChart();
  renderAchievements();
}

function renderQuestList() {
  const list = document.getElementById('quest-list');
  const statusVal = filterStatus.value;
  const subjectVal = filterSubject.value;

  const filtered = state.quests.filter(q => {
    const matchStatus = statusVal === 'all' || (statusVal === 'completed' ? q.completed : !q.completed);
    const matchSubject = subjectVal === 'all' || q.subject === subjectVal;
    return matchStatus && matchSubject;
  });

  if (filtered.length === 0) {
    list.innerHTML = '<li class="empty-state">No quests here yet. Create your first study quest above!</li>';
    return;
  }

  list.innerHTML = filtered.map(q => `
    <li class="quest-item ${q.completed ? 'done' : ''}">
      <div>
        <strong class="quest-title">${escapeHtml(q.title)}</strong>
        ${q.description ? `<p class="quest-desc">${escapeHtml(q.description)}</p>` : ''}
        <div class="quest-meta">
          <span class="tag">${escapeHtml(q.subject)}</span>
          <span class="tag ${q.priority.toLowerCase()}">${q.priority}</span>
          ${q.deadline ? `<span class="tag">Due ${q.deadline}</span>` : ''}
          ${q.xpAwarded ? '<span class="tag low">+20 XP claimed</span>' : ''}
        </div>
      </div>
      <div class="quest-actions">
        <button class="btn btn-primary" onclick="toggleQuest('${q.id}')">${q.completed ? 'Undo' : 'Complete'}</button>
        <button class="btn btn-ghost" onclick="editQuest('${q.id}')">Edit</button>
        <button class="btn btn-danger" onclick="deleteQuest('${q.id}')">Delete</button>
      </div>
    </li>
  `).join('');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function renderWeekChart() {
  const container = document.getElementById('week-chart');
  const days = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    days.push({ label: dayNames[d.getDay()], count: state.activityLog[key] || 0 });
  }

  const max = Math.max(1, ...days.map(d => d.count));
  container.innerHTML = days.map(d => `
    <div class="bar-col">
      <div class="bar-track" title="${d.count} completed">
        <div class="bar-fill" style="height: ${(d.count / max) * 100}%"></div>
      </div>
      <span class="bar-label">${d.label}</span>
    </div>
  `).join('');
}

function renderAchievements() {
  const grid = document.getElementById('badges-grid');
  grid.innerHTML = ACHIEVEMENTS.map(a => {
    const unlocked = a.check(state);
    return `
      <div class="badge-card ${unlocked ? 'unlocked' : ''}">
        <div class="badge-icon">${a.icon}</div>
        <div class="badge-title">${a.title}</div>
        <div class="badge-desc">${a.desc}</div>
      </div>
    `;
  }).join('');
}

// Pomodoro Timer
let timerMode = 'focus';
let secondsLeft = 25 * 60;
let timerInterval = null;

const timerDisplay = document.getElementById('timer-display');
const timerCaption = document.getElementById('timer-caption');

function updateTimerDisplay() {
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  timerDisplay.textContent = `${mins}:${secs}`;
}

document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    clearInterval(timerInterval);
    timerInterval = null;
    timerMode = btn.dataset.mode;
    secondsLeft = timerMode === 'focus' ? 25 * 60 : 5 * 60;
    timerCaption.textContent = timerMode === 'focus'
      ? 'Stay locked in. Finish a session to earn progress credit.'
      : 'Take a quick breather and reset your eyes.';
    updateTimerDisplay();
  });
});

document.getElementById('timer-start').addEventListener('click', () => {
  if (timerInterval) return;
  timerInterval = setInterval(() => {
    secondsLeft -= 1;
    updateTimerDisplay();
    if (secondsLeft <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      if (timerMode === 'focus') {
        state.pomodorosCompleted += 1;
        saveState();
        render();
        showToast('Focus session complete! Logged to your stats.');
      } else {
        showToast('Break finished! Ready for another round?');
      }
      secondsLeft = timerMode === 'focus' ? 25 * 60 : 5 * 60;
      updateTimerDisplay();
    }
  }, 1000);
});

document.getElementById('timer-pause').addEventListener('click', () => {
  clearInterval(timerInterval);
  timerInterval = null;
});

document.getElementById('timer-reset').addEventListener('click', () => {
  clearInterval(timerInterval);
  timerInterval = null;
  secondsLeft = timerMode === 'focus' ? 25 * 60 : 5 * 60;
  updateTimerDisplay();
});

// Sidebar smooth scrolling
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const targetMap = {
      dashboard: '.hero',
      quests: '#quests-panel',
      timer: '#timer-panel',
      achievements: '#achievements-panel'
    };
    document.querySelector(targetMap[btn.dataset.section])?.scrollIntoView({ behavior: 'smooth' });
  });
});

// Initial render
updateTimerDisplay();
render();