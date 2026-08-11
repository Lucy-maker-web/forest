const moodOptions = [
  { value: '开心', emoji: '😊', label: '开心' },
  { value: '平静', emoji: '😌', label: '平静' },
  { value: '疲惫', emoji: '😴', label: '疲惫' },
  { value: '压力', emoji: '😵', label: '压力' },
  { value: '愉悦', emoji: '✨', label: '愉悦' },
  { value: '难过', emoji: '💛', label: '难过' }
];

const storageKey = 'emotion-checkin-entries';
const themeKey = 'emotion-theme';
const moodOptionsEl = document.getElementById('mood-options');
const noteEl = document.getElementById('note');
const saveBtn = document.getElementById('save-btn');
const messageEl = document.getElementById('message');
const historyListEl = document.getElementById('history-list');
const countBadgeEl = document.getElementById('count-badge');
const statsGridEl = document.getElementById('stats-grid');
const themeToggleEl = document.getElementById('theme-toggle');

let selectedMood = '';

function getEntries() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || [];
  } catch (error) {
    return [];
  }
}

function saveEntries(entries) {
  localStorage.setItem(storageKey, JSON.stringify(entries));
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getDateKey(dateString) {
  const date = new Date(dateString);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getStreak(entries) {
  if (!entries.length) {
    return 0;
  }

  const dates = new Set(entries.map((entry) => getDateKey(entry.createdAt)));
  const today = new Date();
  let streak = 0;

  for (let offset = 0; offset < 365; offset += 1) {
    const day = new Date(today);
    day.setDate(today.getDate() - offset);
    const key = getDateKey(day.toISOString());

    if (dates.has(key)) {
      streak += 1;
    } else if (streak > 0) {
      break;
    }
  }

  return streak;
}

function applyTheme(theme) {
  document.body.dataset.theme = theme;
  localStorage.setItem(themeKey, theme);
  themeToggleEl.textContent = theme === 'light' ? '☀️ 浅色' : '🌙 深色';
}

function renderMoodOptions() {
  moodOptionsEl.innerHTML = '';

  moodOptions.forEach((mood) => {
    const button = document.createElement('button');
    button.className = 'mood-btn';
    button.type = 'button';
    button.innerHTML = `<span class="mood-emoji">${mood.emoji}</span><span>${mood.label}</span>`;

    if (selectedMood === mood.value) {
      button.classList.add('active');
    }

    button.addEventListener('click', () => {
      selectedMood = mood.value;
      renderMoodOptions();
    });

    moodOptionsEl.appendChild(button);
  });
}

function renderStats(entries) {
  const total = entries.length;
  const streak = getStreak(entries);
  const today = new Date();
  const todayKey = getDateKey(today.toISOString());
  const checkedToday = entries.some((entry) => getDateKey(entry.createdAt) === todayKey);
  const latestMood = entries[0] ? entries[0].mood : '还未打卡';

  const cards = [
    { label: '打卡次数', value: `${total} 次`, hint: '累计记录' },
    { label: '连续天数', value: `${streak} 天`, hint: '保持陪伴' },
    { label: '今日状态', value: checkedToday ? latestMood : '还没打卡', hint: checkedToday ? '今天已经记录' : '给自己一点时间' }
  ];

  statsGridEl.innerHTML = cards
    .map(
      (card) => `
        <div class="stat-card">
          <span class="stat-label">${card.label}</span>
          <div class="stat-value">${card.value}</div>
          <small>${card.hint}</small>
        </div>
      `
    )
    .join('');
}

function renderEntries() {
  const entries = [...getEntries()].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  countBadgeEl.textContent = `${entries.length} 条`;

  if (!entries.length) {
    historyListEl.innerHTML = '<div class="empty-state">还没有打卡记录，先写下今天的心情吧。</div>';
    return;
  }

  historyListEl.innerHTML = entries
    .map((entry) => {
      const mood = moodOptions.find((item) => item.value === entry.mood) || moodOptions[0];
      const createdAt = new Date(entry.createdAt).toLocaleString('zh-CN', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      return `
        <article class="entry-card">
          <div class="entry-meta">
            <strong>${mood.emoji} ${escapeHtml(entry.mood)}</strong>
            <span>${createdAt}</span>
          </div>
          <p class="entry-note">${escapeHtml(entry.note)}</p>
        </article>
      `;
    })
    .join('');
}

function showMessage(text) {
  messageEl.textContent = text;
}

saveBtn.addEventListener('click', () => {
  const note = noteEl.value.trim();

  if (!selectedMood) {
    showMessage('先选择一种情绪，再进行打卡。');
    return;
  }

  const entry = {
    id: Date.now(),
    mood: selectedMood,
    note: note || '今天没有写太多，只想记下这一刻。',
    createdAt: new Date().toISOString()
  };

  const entries = [entry, ...getEntries()].slice(0, 8);
  saveEntries(entries);
  noteEl.value = '';
  selectedMood = '';
  renderMoodOptions();
  renderStats(entries);
  renderEntries();
  showMessage('打卡成功，愿你今天也能好好照顾自己。');
});

themeToggleEl.addEventListener('click', () => {
  const nextTheme = document.body.dataset.theme === 'light' ? 'dark' : 'light';
  applyTheme(nextTheme);
});

const savedTheme = localStorage.getItem(themeKey) || 'dark';
applyTheme(savedTheme);
renderMoodOptions();
renderStats(getEntries());
renderEntries();
