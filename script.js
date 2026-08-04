/**
 * ==========================================================================
 * DAILY HABIT TRACKER SUITE - CENTRALIZED JAVASCRIPT ENGINE
 * ==========================================================================
 * Multi-page architecture engine supporting:
 * - Shared navbar active state highlighting
 * - Centralized LocalStorage state (habits, historyLog, themePreference)
 * - Daily reset & streak calculations (checkNewDay)
 * - Category filter tabs & category tags
 * - GitHub-style 30-day activity heatmap & analytics metrics
 * - Habit Template Packs 1-click import
 * - Dark / Light theme customizer & JSON Data Export/Import
 */

// LocalStorage Keys
const STORAGE_HABITS_KEY = 'habitTracker_habits';
const STORAGE_DATE_KEY = 'habitTracker_lastSavedDate';
const STORAGE_HISTORY_KEY = 'habitTracker_historyLog';
const STORAGE_THEME_KEY = 'habitTracker_theme';

// Central State
let habits = [];
let lastSavedDate = '';
let historyLog = {}; // Format: { "YYYY-MM-DD": countOfCompletedHabits }
let currentTheme = 'light';
let activeCategoryFilter = 'all';

/**
 * Returns a formatted date string YYYY-MM-DD
 * @param {Date} date 
 * @returns {string}
 */
function getFormattedDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Loads all state from localStorage and applies current theme
 */
function loadFromStorage() {
  try {
    const storedHabits = localStorage.getItem(STORAGE_HABITS_KEY);
    const storedDate = localStorage.getItem(STORAGE_DATE_KEY);
    const storedHistory = localStorage.getItem(STORAGE_HISTORY_KEY);
    const storedTheme = localStorage.getItem(STORAGE_THEME_KEY);

    habits = storedHabits ? JSON.parse(storedHabits) : [];
    lastSavedDate = storedDate || '';
    historyLog = storedHistory ? JSON.parse(storedHistory) : {};
    currentTheme = storedTheme || 'light';

    applyTheme(currentTheme);
  } catch (error) {
    console.error('Error loading state from localStorage:', error);
    habits = [];
    lastSavedDate = '';
    historyLog = {};
    currentTheme = 'light';
  }
}

/**
 * Saves state back to localStorage
 */
function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_HABITS_KEY, JSON.stringify(habits));
    localStorage.setItem(STORAGE_DATE_KEY, lastSavedDate);
    localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(historyLog));
    localStorage.setItem(STORAGE_THEME_KEY, currentTheme);
  } catch (error) {
    console.error('Error saving state to localStorage:', error);
  }
}

/**
 * Applies Light or Dark theme to the body element
 * @param {string} theme - 'light' or 'dark'
 */
function applyTheme(theme) {
  currentTheme = theme;
  if (theme === 'dark') {
    document.body.classList.add('dark-theme');
  } else {
    document.body.classList.remove('dark-theme');
  }
}

/**
 * Toggles theme between light and dark
 */
function toggleTheme() {
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';
  applyTheme(newTheme);
  saveToStorage();
}

/**
 * Checks for a new day transition and resets completed flags and streaks accordingly
 */
function checkNewDay() {
  const todayStr = getFormattedDate();

  if (!lastSavedDate) {
    lastSavedDate = todayStr;
    saveToStorage();
    return;
  }

  if (lastSavedDate !== todayStr) {
    const lastDate = new Date(lastSavedDate);
    const currentDate = new Date(todayStr);
    const timeDiff = currentDate.getTime() - lastDate.getTime();
    const diffDays = Math.round(timeDiff / (1000 * 3600 * 24));

    if (diffDays === 1) {
      habits.forEach(habit => {
        if (!habit.completedToday) {
          habit.streak = 0;
        }
        habit.completedToday = false;
      });
    } else if (diffDays > 1) {
      habits.forEach(habit => {
        habit.streak = 0;
        habit.completedToday = false;
      });
    }

    lastSavedDate = todayStr;
    saveToStorage();
  }
}

/**
 * Highlights active tab in persistent navbar based on window location
 */
function updateActiveNavbar() {
  const currentPath = window.location.pathname;
  const navItems = document.querySelectorAll('.nav-item');

  navItems.forEach(item => {
    const href = item.getAttribute('href');
    if (currentPath.endsWith(href) || (href === 'index.html' && (currentPath.endsWith('/') || currentPath === ''))) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
}

/**
 * Helper to escape HTML characters
 */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/* ==========================================================================
   PAGE 1: TRACKER LOGIC (index.html)
   ========================================================================== */

function addHabit(name, category = 'productivity') {
  const trimmedName = name.trim();
  if (!trimmedName) return;

  const newHabit = {
    id: 'habit_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    name: trimmedName,
    category: category,
    completedToday: false,
    streak: 0,
    bestStreak: 0,
    createdAt: getFormattedDate()
  };

  habits.unshift(newHabit);
  saveToStorage();
  renderTracker();
}

function toggleHabit(id, event) {
  const habit = habits.find(h => h.id === id);
  if (!habit) return;

  habit.completedToday = !habit.completedToday;
  const todayStr = getFormattedDate();

  if (habit.completedToday) {
    habit.streak += 1;
    habit.bestStreak = Math.max(habit.bestStreak || 0, habit.streak);
    
    // Log history completion count
    historyLog[todayStr] = (historyLog[todayStr] || 0) + 1;

    if (event) triggerConfetti(event.clientX, event.clientY);
  } else {
    habit.streak = Math.max(0, habit.streak - 1);
    if (historyLog[todayStr]) {
      historyLog[todayStr] = Math.max(0, historyLog[todayStr] - 1);
    }
  }

  saveToStorage();
  renderTracker();
}

function deleteHabit(id) {
  const cardEl = document.querySelector(`.habit-card[data-id="${id}"]`);
  if (cardEl) {
    cardEl.classList.add('deleting');
    setTimeout(() => {
      habits = habits.filter(h => h.id !== id);
      saveToStorage();
      renderTracker();
    }, 300);
  } else {
    habits = habits.filter(h => h.id !== id);
    saveToStorage();
    renderTracker();
  }
}

function triggerConfetti(x, y) {
  const colors = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#3b82f6'];
  for (let i = 0; i < 20; i++) {
    const particle = document.createElement('div');
    particle.className = 'confetti-particle';
    const angle = Math.random() * Math.PI * 2;
    const distance = 30 + Math.random() * 70;
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    particle.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
    particle.style.setProperty('--dy', `${Math.sin(angle) * distance - 20}px`);
    document.body.appendChild(particle);
    setTimeout(() => particle.remove(), 850);
  }
}

function renderTracker() {
  const habitListEl = document.getElementById('habit-list');
  const emptyStateEl = document.getElementById('empty-state');
  if (!habitListEl) return; // Not on index.html

  // Compute stats
  const totalHabits = habits.length;
  const completedTodayCount = habits.filter(h => h.completedToday).length;
  const longestStreak = totalHabits > 0 ? Math.max(...habits.map(h => h.streak)) : 0;
  const completionPercent = totalHabits > 0 ? Math.round((completedTodayCount / totalHabits) * 100) : 0;

  // Update Stats Header
  const statTotal = document.getElementById('stat-total');
  const statCompleted = document.getElementById('stat-completed');
  const statStreak = document.getElementById('stat-streak');
  const progressFill = document.getElementById('progress-bar-fill');
  const progressPercentage = document.getElementById('progress-percentage');
  const currentDateEl = document.getElementById('current-date');
  const habitCountBadge = document.getElementById('habit-count-badge');

  if (statTotal) statTotal.textContent = totalHabits;
  if (statCompleted) statCompleted.textContent = `${completedTodayCount} / ${totalHabits}`;
  if (statStreak) statStreak.textContent = `${longestStreak} ${longestStreak === 1 ? 'day' : 'days'}`;
  if (progressFill) progressFill.style.width = `${completionPercent}%`;
  if (progressPercentage) progressPercentage.textContent = `${completionPercent}%`;
  if (habitCountBadge) habitCountBadge.textContent = `${totalHabits} ${totalHabits === 1 ? 'Habit' : 'Habits'}`;
  if (currentDateEl) {
    const options = { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' };
    currentDateEl.textContent = new Date().toLocaleDateString('en-US', options);
  }

  // Filter Habits by Category Filter
  const filteredHabits = activeCategoryFilter === 'all' 
    ? habits 
    : habits.filter(h => h.category === activeCategoryFilter);

  if (filteredHabits.length === 0) {
    emptyStateEl.classList.remove('hidden');
    habitListEl.innerHTML = '';
  } else {
    emptyStateEl.classList.add('hidden');
    habitListEl.innerHTML = filteredHabits.map(habit => {
      const isCompleted = habit.completedToday;
      const streakCount = habit.streak;
      const category = habit.category || 'productivity';

      return `
        <li class="habit-card ${isCompleted ? 'completed' : ''}" data-id="${habit.id}">
          <button 
            type="button" 
            class="check-btn" 
            onclick="toggleHabit('${habit.id}', event)"
            aria-label="${isCompleted ? 'Mark incomplete' : 'Mark complete'}"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </button>

          <div class="habit-info">
            <div class="habit-header-row">
              <span class="habit-name">${escapeHtml(habit.name)}</span>
              <span class="cat-badge ${category}">${category}</span>
            </div>
            <span class="streak-badge ${streakCount > 0 ? 'active-streak' : ''}">
              <svg class="flame-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C9.5 5 4 8.5 4 15c0 4.42 3.58 8 8 8s8-3.58 8-8c0-2.5-1.2-5-3-6.5-.5-.42-1.25-.08-1.25.58 0 1.2-.5 2.42-1.5 3.17-1 0.75-2.25.75-3.25.25-.5-.25-1-.1-1.25.4-.5 1-1.75 1.5-2.75 1.5-1.66 0-3-1.34-3-3 0-1.2.6-2.3 1.5-3 .5-.4 1.1-.15 1.1.45 0 .6.3 1.25.9 1.55.6.3 1.3.15 1.7-.35L12 2z"/>
              </svg>
              ${streakCount} ${streakCount === 1 ? 'day' : 'days'} streak
            </span>
          </div>

          <button 
            type="button" 
            class="delete-btn" 
            onclick="deleteHabit('${habit.id}')"
            aria-label="Delete habit"
            title="Delete habit"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </li>
      `;
    }).join('');
  }
}

/* ==========================================================================
   PAGE 2: ANALYTICS LOGIC (analytics.html)
   ========================================================================== */

function renderAnalytics() {
  const heatmapGridEl = document.getElementById('heatmap-grid');
  const leaderboardListEl = document.getElementById('leaderboard-list');
  if (!heatmapGridEl) return; // Not on analytics.html

  // 1. Build 30-day Activity Heatmap Grid
  const days = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = getFormattedDate(d);
    const count = historyLog[dateStr] || 0;
    
    // Determine heat level 0-4
    let level = 0;
    if (count >= 4) level = 4;
    else if (count === 3) level = 3;
    else if (count === 2) level = 2;
    else if (count === 1) level = 1;

    days.push({ dateStr, count, level, dayNum: d.getDate() });
  }

  heatmapGridEl.innerHTML = days.map(day => `
    <div class="heatmap-day level-${day.level}" title="${day.dateStr}: ${day.count} habits completed">
      ${day.dayNum}
    </div>
  `).join('');

  // 2. Render Best Streak Leaderboard
  if (leaderboardListEl) {
    if (habits.length === 0) {
      leaderboardListEl.innerHTML = `<li class="leaderboard-item"><p style="color:var(--text-muted)">No habits tracked yet.</p></li>`;
    } else {
      const sorted = [...habits].sort((a, b) => (b.bestStreak || b.streak) - (a.bestStreak || a.streak));
      leaderboardListEl.innerHTML = sorted.map((habit, index) => `
        <li class="leaderboard-item">
          <div style="display:flex; align-items:center; gap:0.75rem">
            <span class="leaderboard-rank">#${index + 1}</span>
            <div>
              <strong style="font-size:0.95rem">${escapeHtml(habit.name)}</strong>
              <span class="cat-badge ${habit.category}" style="margin-left:0.5rem">${habit.category}</span>
            </div>
          </div>
          <span class="streak-badge active-streak">
            🔥 ${habit.bestStreak || habit.streak} Days Best
          </span>
        </li>
      `).join('');
    }
  }

  // 3. Weekly Consistency Overview
  const weeklyRateEl = document.getElementById('weekly-consistency-rate');
  if (weeklyRateEl && habits.length > 0) {
    const completedCount = habits.filter(h => h.completedToday).length;
    const rate = Math.round((completedCount / habits.length) * 100);
    weeklyRateEl.textContent = `${rate}% Today's Rate`;
  }
}

/* ==========================================================================
   PAGE 3: TEMPLATES LOGIC (templates.html)
   ========================================================================== */

const HABIT_PACKS = [
  {
    id: 'morning',
    title: 'Morning Mastery',
    icon: '🌅',
    description: 'Kickstart your morning with clarity, hydration, and movement.',
    habits: [
      { name: 'Drink 500ml water after waking', category: 'health' },
      { name: '10 minutes morning stretch / yoga', category: 'fitness' },
      { name: '5 minutes mindfulness meditation', category: 'mindfulness' }
    ]
  },
  {
    id: 'developer',
    title: 'Developer Deep Work',
    icon: '💻',
    description: 'Maximize focus, clean code habits, and continuous learning.',
    habits: [
      { name: 'Code 60 minutes uninterrupted', category: 'productivity' },
      { name: 'Read 1 tech article / documentation', category: 'learning' },
      { name: 'Post-work desk posture stretch', category: 'health' }
    ]
  },
  {
    id: 'fitness',
    title: 'Health & Vitality',
    icon: '🏋️',
    description: 'Build core physical health, active steps, and nutrition.',
    habits: [
      { name: 'Reach 8,000 daily steps', category: 'fitness' },
      { name: 'Eat 2 servings of fresh fruits', category: 'health' },
      { name: 'No sugar drinks today', category: 'health' }
    ]
  },
  {
    id: 'growth',
    title: 'Mindful Growth',
    icon: '📚',
    description: 'Expand your mind, express gratitude, and learn every day.',
    habits: [
      { name: 'Read 15 pages of a book', category: 'learning' },
      { name: 'Write 3 things you are grateful for', category: 'mindfulness' },
      { name: 'Learn 3 new vocabulary words', category: 'learning' }
    ]
  }
];

function importHabitPack(packId) {
  const pack = HABIT_PACKS.find(p => p.id === packId);
  if (!pack) return;

  pack.habits.forEach(item => {
    addHabit(item.name, item.category);
  });

  alert(`Added "${pack.title}" pack (${pack.habits.length} habits) to your tracker!`);
}

function renderTemplates() {
  const templatesGridEl = document.getElementById('templates-grid');
  if (!templatesGridEl) return; // Not on templates.html

  templatesGridEl.innerHTML = HABIT_PACKS.map(pack => `
    <div class="template-card">
      <div class="template-header">
        <div class="template-icon">${pack.icon}</div>
        <div class="template-title">
          <h3>${pack.title}</h3>
          <p>${pack.description}</p>
        </div>
      </div>
      <ul class="template-habits-list">
        ${pack.habits.map(h => `
          <li class="template-habit-item">
            <span class="cat-badge ${h.category}">${h.category}</span>
            <span>${escapeHtml(h.name)}</span>
          </li>
        `).join('')}
      </ul>
      <button class="btn-secondary" onclick="importHabitPack('${pack.id}')">
        + Add Pack to My Tracker
      </button>
    </div>
  `).join('');
}

/* ==========================================================================
   PAGE 4: SETTINGS LOGIC (settings.html)
   ========================================================================== */

function exportDataJSON() {
  const backupData = {
    version: '2.0',
    exportDate: new Date().toISOString(),
    habits: habits,
    lastSavedDate: lastSavedDate,
    historyLog: historyLog
  };

  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `habit_tracker_backup_${getFormattedDate()}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

function importDataJSON(fileEvent) {
  const file = fileEvent.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result);
      if (imported.habits && Array.isArray(imported.habits)) {
        habits = imported.habits;
        lastSavedDate = imported.lastSavedDate || getFormattedDate();
        historyLog = imported.historyLog || {};
        saveToStorage();
        alert('Data successfully imported!');
        window.location.href = 'index.html';
      } else {
        alert('Invalid data format in JSON file.');
      }
    } catch (err) {
      alert('Error reading JSON file.');
    }
  };
  reader.readAsText(file);
}

function resetAllData() {
  if (confirm('Are you sure you want to clear all habit data and history? This cannot be undone.')) {
    habits = [];
    historyLog = {};
    lastSavedDate = getFormattedDate();
    saveToStorage();
    alert('All data has been cleared.');
    window.location.reload();
  }
}

function initSettings() {
  const themeToggle = document.getElementById('theme-toggle-switch');
  if (themeToggle) {
    themeToggle.checked = currentTheme === 'dark';
    themeToggle.addEventListener('change', () => {
      toggleTheme();
    });
  }
}

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */

function init() {
  loadFromStorage();
  checkNewDay();
  updateActiveNavbar();

  // Route Initialization
  renderTracker();
  renderAnalytics();
  renderTemplates();
  initSettings();

  // Add Habit Form Listener (if on index.html)
  const habitForm = document.getElementById('add-habit-form');
  const habitInput = document.getElementById('habit-input');
  const categorySelect = document.getElementById('category-select');

  if (habitForm) {
    habitForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const cat = categorySelect ? categorySelect.value : 'productivity';
      addHabit(habitInput.value, cat);
      habitInput.value = '';
      habitInput.focus();
    });
  }

  // Category Filter Tabs (if on index.html)
  const filterTabs = document.querySelectorAll('.cat-tab');
  filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      filterTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeCategoryFilter = tab.dataset.category;
      renderTracker();
    });
  });
}

document.addEventListener('DOMContentLoaded', init);
