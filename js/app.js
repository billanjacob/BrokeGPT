/* ============================================================
   DATE DISPLAY HELPER
   ============================================================ */

function updateExpDateDisplay(value) {
  const display = document.getElementById('exp-date-display');
  if (!display) return;
  if (value) {
    display.textContent = formatDate(value);
    display.classList.remove('placeholder');
  } else {
    display.textContent = 'Select date';
    display.classList.add('placeholder');
  }
}

/* ============================================================
   DUPLICATE EXPENSE DETECTION
   ============================================================ */

let _pendingExpenseSave = null;

function findDuplicates(amount, category, targetMonthId) {
  const monthId = targetMonthId || currentMonthId;
  const month = appData.months[monthId];
  if (!month) return [];
  return (month.expenses || []).filter(e =>
    e.amount === amount && e.category === category
  );
}

function checkAmountHint() {
  const hint = document.getElementById('exp-amount-hint');
  if (!hint) return;
  if (editingExpenseId) { hint.style.display = 'none'; return; }

  const amount = parseAmountInput(document.getElementById('exp-amount').value);
  if (isNaN(amount) || amount <= 0) { hint.style.display = 'none'; return; }

  const date = document.getElementById('exp-date').value;
  const monthId = date ? date.slice(0, 7) : currentMonthId;
  const month = appData.months[monthId];
  if (!month) { hint.style.display = 'none'; return; }

  const matches = (month.expenses || []).filter(e => e.amount === amount);
  if (matches.length === 0) { hint.style.display = 'none'; return; }

  const list = document.getElementById('exp-amount-hint-list');
  if (list) {
    list.innerHTML = matches.map(e =>
      `<div class="exp-amount-hint-item">
        <span class="exp-amount-hint-name">${escapeHtml(e.name)}</span>
        <span class="exp-amount-hint-meta">${formatDateShort(e.date)} &middot; ${escapeHtml(e.category)}</span>
      </div>`
    ).join('');
  }
  hint.style.display = 'block';
}

function checkDuplicatesInline() {
  const inlineWarn = document.getElementById('exp-dup-inline');
  if (!inlineWarn) return;

  if (editingExpenseId) { inlineWarn.style.display = 'none'; return; }

  const name     = document.getElementById('exp-name').value.trim();
  const amount   = parseAmountInput(document.getElementById('exp-amount').value);
  const category = document.getElementById('exp-category').value;
  const date     = document.getElementById('exp-date').value;

  if (!name || isNaN(amount) || amount < 0 || !category || !date) {
    inlineWarn.style.display = 'none';
    return;
  }

  const dupes = findDuplicates(amount, category);
  if (dupes.length === 0) { inlineWarn.style.display = 'none'; return; }

  const list = document.getElementById('exp-dup-inline-list');
  if (list) {
    list.innerHTML = dupes.map(e =>
      `<div class="exp-dup-inline-item">
        <span class="exp-dup-inline-name">${escapeHtml(e.name)}</span>
        <span class="exp-dup-inline-meta">${formatDateShort(e.date)} &middot; ${formatCurrency(e.amount)}</span>
      </div>`
    ).join('');
  }
  inlineWarn.style.display = 'block';
}

function openDupWarningModal(dupes, proceed) {
  _pendingExpenseSave = proceed;
  const list = document.getElementById('dup-list');
  if (list) {
    list.innerHTML = dupes.map(e =>
      `<div class="dup-item">
        <span class="dup-item-name">${escapeHtml(e.name)}</span>
        <span class="dup-item-meta">${formatDateShort(e.date)} &middot; ${formatCurrency(e.amount)}</span>
      </div>`
    ).join('');
  }
  openModal('modal-dup');
}

/* ============================================================
   NAVIGATION
   ============================================================ */

function navigateTo(viewName) {
  currentView = viewName;

  document.querySelectorAll('.nav-item').forEach(item => {
    const isActive = item.dataset.view === viewName;
    item.classList.toggle('active', isActive);
    item.setAttribute('aria-current', isActive ? 'page' : 'false');
  });

  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add('active');

  closeSidebar();

  updateMonthNav();

  if (viewName === 'dashboard') renderDashboard();
  if (viewName === 'expenses') renderExpenses();
  if (viewName === 'analytics') renderAnalytics();
  if (viewName === 'trends') renderTrends();
  if (viewName === 'budget') renderBudgetPlanner();
  if (viewName === 'history') renderHistory();
  if (viewName === 'settings') renderSettings();
  if (viewName === 'fuel') renderFuel();
  if (viewName === 'search') renderSearchView();
}

/* ============================================================
   REFRESH
   ============================================================ */

function refreshCurrentView() {
  if (currentView === 'dashboard') renderDashboard();
  if (currentView === 'expenses') renderExpenses();
  if (currentView === 'analytics') renderAnalytics();
  if (currentView === 'trends') renderTrends();
  if (currentView === 'budget') renderBudgetPlanner();
  if (currentView === 'history') renderHistory();
  if (currentView === 'settings') renderSettings();
  if (currentView === 'fuel') renderFuel();
  if (currentView === 'search') renderSearchView();
}

/* ============================================================
   SIDEBAR (mobile)
   ============================================================ */

function openSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  const toggle = document.getElementById('menu-toggle');
  sidebar.classList.add('open');
  overlay.classList.add('active');
  overlay.style.display = 'block';
  toggle.setAttribute('aria-expanded', 'true');
  sidebar.querySelector('.nav-item').focus();
}

function closeSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  const toggle = document.getElementById('menu-toggle');
  sidebar.classList.remove('open');
  overlay.classList.remove('active');
  toggle.setAttribute('aria-expanded', 'false');
  setTimeout(() => { if (!sidebar.classList.contains('open')) overlay.style.display = 'none'; }, 300);
}

function toggleSidebar() {
  if (window.innerWidth <= 768) {
    const sidebar = document.getElementById('sidebar');
    if (sidebar.classList.contains('open')) closeSidebar();
    else openSidebar();
  } else {
    document.body.classList.toggle('sidebar-collapsed');
  }
}

/* ============================================================
   MONTH NAV
   ============================================================ */

function updateSidebarMonthLabel() {
  const lbl = document.getElementById('sidebar-month-label');
  if (lbl) lbl.textContent = formatMonthName(currentMonthId);
  updateMonthNav();
}

function updateMonthNav() {
  const label = formatMonthName(currentMonthId);
  const el = document.getElementById('month-nav-label');
  if (el) el.textContent = label;

  const picker = document.getElementById('month-picker-input');
  if (picker) picker.value = currentMonthId;

  const nav = document.querySelector('.header-month-nav');
  if (nav) {
    const showNav = currentView === 'dashboard' || currentView === 'expenses';
    nav.style.visibility = showNav ? '' : 'hidden';
  }
}

function navigateMonth(delta) {
  const [y, m] = currentMonthId.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  currentMonthId = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  ensureMonth(currentMonthId);
  updateSidebarMonthLabel();
  refreshCurrentView();
}

/* ============================================================
   EXPENSE MODAL — ADD / EDIT
   ============================================================ */

function updatePaidLabel() {
  const toggle = document.getElementById('exp-paid');
  const label = document.getElementById('exp-paid-label');
  if (!toggle || !label) return;
  label.textContent = toggle.checked ? 'Paid' : 'Unpaid';
  label.style.color = toggle.checked ? 'var(--color-success)' : '';
}

function setModeToggle(mode) {
  const val = mode || 'Cash';
  document.getElementById('exp-mode').value = val;
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === val);
  });
}

function openAddExpenseModal() {
  editingExpenseId = null;
  document.getElementById('expense-modal-title').textContent = 'Add Expense';
  document.getElementById('expense-save-btn').textContent = 'Submit Expense';

  const form = document.getElementById('expense-form');
  form.reset();
  populateCategorySelects();
  setModeToggle('GPay');

  const dateInput = document.getElementById('exp-date');
  const today = getTodayStr();
  const todayMonth = today.slice(0, 7);
  if (currentView === 'search') {
    dateInput.value = today;
  } else if (currentMonthId === todayMonth) {
    dateInput.value = today;
  } else if (currentMonthId < todayMonth) {
    const [y, m] = currentMonthId.split('-').map(Number);
    const lastDay = new Date(y, m, 0).getDate();
    dateInput.value = `${currentMonthId}-${String(lastDay).padStart(2, '0')}`;
  } else {
    dateInput.value = `${currentMonthId}-01`;
  }
  updateExpDateDisplay(dateInput.value);
  document.getElementById('exp-amount-prefix').textContent = appData.settings.currency || '₹';
  document.getElementById('expense-add-another-btn').style.display = 'inline-flex';
  const dupInline = document.getElementById('exp-dup-inline');
  if (dupInline) dupInline.style.display = 'none';
  const amountHint = document.getElementById('exp-amount-hint');
  if (amountHint) amountHint.style.display = 'none';
  const paidToggle = document.getElementById('exp-paid');
  if (paidToggle) { paidToggle.checked = true; updatePaidLabel(); }

  openModal('modal-expense');
}

function openEditExpenseModal(expenseId) {
  const month = appData.months[currentMonthId];
  if (!month) return;
  const expense = (month.expenses || []).find(e => e.id === expenseId);
  if (!expense) return;

  editingExpenseId = expenseId;
  document.getElementById('expense-modal-title').textContent = 'Edit Expense';
  document.getElementById('expense-save-btn').textContent = 'Save Changes';
  document.getElementById('expense-add-another-btn').style.display = 'none';

  populateCategorySelects();
  document.getElementById('exp-name').value = expense.name;
  document.getElementById('exp-amount').value = formatAmountInput(String(expense.amount));
  setCategoryValue(expense.category);
  document.getElementById('exp-date').value = expense.date;
  updateExpDateDisplay(expense.date);
  document.getElementById('exp-note').value = expense.note || '';
  document.getElementById('exp-amount-prefix').textContent = appData.settings.currency || '₹';
  setModeToggle(expense.mode || 'Cash');
  const dupInlineEdit = document.getElementById('exp-dup-inline');
  if (dupInlineEdit) dupInlineEdit.style.display = 'none';
  const paidToggleEdit = document.getElementById('exp-paid');
  if (paidToggleEdit) { paidToggleEdit.checked = expense.paid ?? false; updatePaidLabel(); }

  openModal('modal-expense');
}

function populateCategorySelects() {
  const hiddenInput = document.getElementById('exp-category');
  const dropdown = document.getElementById('cat-search-dropdown');
  const searchInput = document.getElementById('exp-cat-search');
  if (hiddenInput) hiddenInput.value = '';
  if (searchInput) searchInput.value = '';
  if (dropdown) dropdown.classList.add('hidden');
  updateCatDisplay('');
}

function setCategoryValue(cat) {
  const hiddenInput = document.getElementById('exp-category');
  if (hiddenInput) hiddenInput.value = cat;
  updateCatDisplay(cat);
  const dropdown = document.getElementById('cat-search-dropdown');
  if (dropdown) dropdown.classList.add('hidden');
  const btn = document.getElementById('exp-cat-btn');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function updateCatDisplay(cat) {
  const iconEl = document.getElementById('exp-cat-icon');
  const labelEl = document.getElementById('exp-cat-label');
  const meta = cat ? getCatMeta(cat) : null;
  if (iconEl) { iconEl.textContent = meta?.icon || 'category'; iconEl.style.color = meta?.color || ''; }
  if (labelEl) { labelEl.textContent = cat || 'Select category…'; labelEl.style.color = cat ? '' : 'var(--text-3)'; }
}

function updateCatIcon(cat) { updateCatDisplay(cat); }

function setCatHighlight(dropdown, idx) {
  const opts = [...dropdown.querySelectorAll('.cat-search-option')];
  opts.forEach((o, i) => o.classList.toggle('highlighted', i === idx));
  if (opts[idx]) opts[idx].scrollIntoView({ block: 'nearest' });
}

function renderCatDropdown(query) {
  const listEl = document.getElementById('cat-search-options-list');
  const dropdown = document.getElementById('cat-search-dropdown');
  if (!listEl || !dropdown) return;
  const sorted = [...appData.categories].sort((a, b) => a.localeCompare(b));
  const filtered = query
    ? sorted.filter(c => c.toLowerCase().startsWith(query.toLowerCase()))
        .concat(sorted.filter(c => !c.toLowerCase().startsWith(query.toLowerCase()) && c.toLowerCase().includes(query.toLowerCase())))
    : sorted;
  if (!filtered.length) {
    listEl.innerHTML = '<div class="cat-search-no-results">No categories found</div>';
  } else {
    listEl.innerHTML = filtered.map(cat => {
      const meta = getCatMeta(cat);
      const icon = meta?.icon || 'category';
      const color = meta?.color || '#64748B';
      return `<button type="button" class="cat-search-option" data-cat="${escapeHtml(cat)}">
        <span class="material-symbols-rounded" style="color:${color};font-size:18px">${icon}</span>
        <span>${escapeHtml(cat)}</span>
      </button>`;
    }).join('');
    listEl.querySelectorAll('.cat-search-option').forEach((btn, i, all) => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        setCategoryValue(btn.dataset.cat);
        checkDuplicatesInline();
      });
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setCategoryValue(btn.dataset.cat);
          checkDuplicatesInline();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (i + 1 < all.length) { all[i + 1].focus(); setCatHighlight(dropdown, i + 1); }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (i > 0) { all[i - 1].focus(); setCatHighlight(dropdown, i - 1); }
          else { const s = document.getElementById('exp-cat-search'); if (s) s.focus(); }
        } else if (e.key === 'Escape') {
          setCategoryValue(document.getElementById('exp-category')?.value || '');
        }
      });
    });
    if (!query) setCatHighlight(dropdown, 0);
  }
  dropdown.classList.remove('hidden');
  const btn = document.getElementById('exp-cat-btn');
  if (btn) btn.setAttribute('aria-expanded', 'true');
}

function handleExpenseFormSubmit(e) {
  e.preventDefault();

  const name = document.getElementById('exp-name').value.trim();
  const amount = parseAmountInput(document.getElementById('exp-amount').value);
  const category = document.getElementById('exp-category').value;
  const date = document.getElementById('exp-date').value;
  const note = document.getElementById('exp-note').value.trim();
  const mode = document.getElementById('exp-mode').value || 'Cash';
  const paid = document.getElementById('exp-paid')?.checked ?? false;

  if (!name) { showToast('Please enter a name.', 'warning'); return; }
  if (isNaN(amount) || amount < 0) { showToast('Please enter a valid amount.', 'warning'); return; }
  if (!category) { showToast('Please select a category.', 'warning'); return; }
  if (!date) { showToast('Please select a date.', 'warning'); return; }

  const targetMonthId = currentView === 'search' ? date.slice(0, 7) : currentMonthId;
  if (currentView !== 'search' && targetMonthId !== currentMonthId) {
    showToast(`Date must be within ${formatMonthName(currentMonthId)}.`, 'warning'); return;
  }

  ensureMonth(targetMonthId);
  const month = appData.months[targetMonthId];
  if (!month) { showToast('Month data not found.', 'error'); return; }

  if (editingExpenseId) {
    const idx = (month.expenses || []).findIndex(e => e.id === editingExpenseId);
    if (idx !== -1) {
      month.expenses[idx] = { ...month.expenses[idx], name, amount, category, date, note, mode, paid };
      syncUpdateExpense(month.expenses[idx]);
      showToast('Expense updated!', 'success');
    }
    closeModal('modal-expense');
    refreshCurrentView();
  } else {
    const dupes = findDuplicates(amount, category, targetMonthId);
    const doSave = () => {
      const newExp = {
        id: generateId('exp'),
        name, amount, category, date, note, mode, paid,
        timestamp: Date.now(),
      };
      month.expenses.push(newExp);
      syncInsertExpense(targetMonthId, newExp);
      showToast('Expense added!', 'success');
      closeModal('modal-expense');
      refreshCurrentView();
      if (!month.salarySet || !month.salary) setTimeout(() => openSalaryModal(), 300);
    };
    if (dupes.length > 0) {
      openDupWarningModal(dupes, doSave);
    } else {
      doSave();
    }
  }
}

function handleAddAnother() {
  const name = document.getElementById('exp-name').value.trim();
  const amount = parseAmountInput(document.getElementById('exp-amount').value);
  const category = document.getElementById('exp-category').value;
  const date = document.getElementById('exp-date').value;
  const note = document.getElementById('exp-note').value.trim();
  const mode = document.getElementById('exp-mode').value || 'Cash';
  const paid = document.getElementById('exp-paid')?.checked ?? false;

  if (!name) { showToast('Please enter a name.', 'warning'); return; }
  if (isNaN(amount) || amount < 0) { showToast('Please enter a valid amount.', 'warning'); return; }
  if (!category) { showToast('Please select a category.', 'warning'); return; }
  if (!date) { showToast('Please select a date.', 'warning'); return; }

  const targetMonthId = currentView === 'search' ? date.slice(0, 7) : currentMonthId;
  if (currentView !== 'search' && targetMonthId !== currentMonthId) {
    showToast(`Date must be within ${formatMonthName(currentMonthId)}.`, 'warning'); return;
  }

  ensureMonth(targetMonthId);
  const month = appData.months[targetMonthId];
  if (!month) { showToast('Month data not found.', 'error'); return; }

  const doSaveAnother = () => {
    const newExp = {
      id: generateId('exp'),
      name, amount, category, date, note, mode, paid,
      timestamp: Date.now(),
    };
    month.expenses.push(newExp);
    syncInsertExpense(targetMonthId, newExp);
    showToast('Expense added!', 'success');
    document.getElementById('exp-name').value = '';
    document.getElementById('exp-amount').value = '';
    document.getElementById('exp-note').value = '';
    checkDuplicatesInline();
    document.getElementById('exp-amount').focus();
    refreshCurrentView();
  };

  const dupes = findDuplicates(amount, category, targetMonthId);
  if (dupes.length > 0) {
    openDupWarningModal(dupes, doSaveAnother);
  } else {
    doSaveAnother();
  }
}

/* ============================================================
   DELETE EXPENSE MODAL
   ============================================================ */

function openDeleteExpenseModal(expenseId) {
  const month = appData.months[currentMonthId];
  if (!month) return;
  const expense = (month.expenses || []).find(e => e.id === expenseId);
  if (!expense) return;

  deleteTarget = expenseId;
  deleteContext = 'expense';
  document.getElementById('delete-modal-body').textContent =
    `Delete "${expense.name}" (${formatCurrency(expense.amount)})? This cannot be undone.`;
  openModal('modal-delete');
}

function handleDeleteConfirm() {
  if (deleteContext === 'expense') {
    const month = appData.months[currentMonthId];
    if (month) {
      month.expenses = (month.expenses || []).filter(e => e.id !== deleteTarget);
      syncDeleteExpense(deleteTarget);
      showToast('Expense deleted.', 'success');
      refreshCurrentView();
    }
  }
  deleteTarget = null;
  deleteContext = null;
  closeModal('modal-delete');
}

/* ============================================================
   VIEW EXPENSE MODAL
   ============================================================ */

let viewExpenseId = null;

function openViewExpenseModal(expenseId) {
  const month = appData.months[currentMonthId];
  if (!month) return;
  const expense = (month.expenses || []).find(e => e.id === expenseId);
  if (!expense) return;

  viewExpenseId = expenseId;
  const meta = getCatMeta(expense.category);

  const iconHeader = document.getElementById('view-expense-icon-header');
  const iconEl = document.getElementById('view-expense-icon');
  if (iconHeader) iconHeader.style.background = `${meta.color}18`;
  if (iconEl) { iconEl.textContent = meta.icon; iconEl.style.color = meta.color; iconEl.style.background = 'transparent'; }

  document.getElementById('view-expense-modal-title').textContent = expense.name;

  const rows = [
    ['Amount', `${expense.amount < 0 ? '+ ' : ''}${formatCurrency(expense.amount)}`, true],
    ['Category', expense.category],
    ['Date', formatDate(expense.date)],
    ['Mode', expense.mode || 'Cash'],
  ];
  if (expense.note) rows.push(['Note', expense.note]);
  if (expense.paid === false) rows.push(['Status', 'Unpaid']);

  document.getElementById('view-expense-details').innerHTML = rows.map(([label, value, raw]) => `
    <div class="view-expense-row">
      <span class="view-expense-label">${label}</span>
      <span class="view-expense-value">${raw ? value : escapeHtml(String(value))}</span>
    </div>`).join('');

  openModal('modal-view-expense');
}

/* ============================================================
   SALARY MODAL
   ============================================================ */

function openSalaryModal() {
  document.getElementById('salary-modal-month').textContent = formatMonthName(currentMonthId);
  document.getElementById('salary-prefix').textContent = appData.settings.currency || '₹';
  const month = appData.months[currentMonthId];
  const input = document.getElementById('salary-input');
  input.value = (month && month.salary) ? month.salary : (appData.settings.defaultSalary || '');
  openModal('modal-salary');
}

function handleSalarySave() {
  const val = parseFloat(document.getElementById('salary-input').value);
  if (isNaN(val) || val < 0) { showToast('Enter a valid salary.', 'warning'); return; }
  const month = appData.months[currentMonthId];
  month.salary = val;
  month.salarySet = true;
  syncMonth(currentMonthId);
  closeModal('modal-salary');
  showToast(`Income set to ${formatCurrency(val)} for ${formatMonthShort(currentMonthId)}`, 'success');
  refreshCurrentView();
}

/* ============================================================
   BACKUP — IMPORT
   ============================================================ */

function importBackup(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (evt) => {
    try {
      const parsed = JSON.parse(evt.target.result);
      if (!parsed.months && !parsed.settings) throw new Error('Invalid format');

      const imported = {
        version: APP_VERSION,
        settings: parsed.settings || deepClone(DEFAULT_DATA.settings),
        categories: parsed.categories || [...DEFAULT_CATEGORIES],
        months: parsed.months || {},
      };
      if (imported.settings.budgetAllocations === undefined) imported.settings.budgetAllocations = null;
      DEFAULT_CATEGORIES.forEach(cat => { if (!imported.categories.includes(cat)) imported.categories.unshift(cat); });

      // Clear existing Supabase data (expenses first due to FK)
      await db.from('bgpt_expenses').delete().neq('id', '');
      await db.from('bgpt_months').delete().neq('id', '');

      // Write settings
      await db.from('bgpt_settings').upsert({
        id: 1,
        dark_mode: imported.settings.theme === 'dark',
        currency: imported.settings.currency,
        default_salary: imported.settings.defaultSalary,
        budget_allocations: imported.settings.budgetAllocations,
        categories: imported.categories,
      });

      // Write months then expenses
      const monthRows = Object.values(imported.months).map(m => ({
        id: m.id, salary: m.salary || 0, salary_set: m.salarySet || false,
      }));
      const expenseRows = Object.values(imported.months).flatMap(m =>
        (m.expenses || []).map(e => ({
          id: e.id, month_id: m.id, name: e.name, amount: e.amount,
          category: e.category, date: e.date, note: e.note || '',
          mode: e.mode || 'Cash', timestamp: e.timestamp,
        }))
      );

      if (monthRows.length) await db.from('bgpt_months').insert(monthRows);
      if (expenseRows.length) await db.from('bgpt_expenses').insert(expenseRows);

      appData = imported;
      currentMonthId = getCurrentMonthId();
      analyticsMonthId = currentMonthId;
      applyTheme(appData.settings.theme);
      updateCurrencyPrefixes();
      updateSidebarMonthLabel();
      showToast('Backup imported successfully!', 'success');
      navigateTo('dashboard');
    } catch (err) {
      console.error(err);
      showToast('Invalid backup file. Please use a BrokeGPT JSON export.', 'error');
    }
  };
  reader.readAsText(file);
}

/* ============================================================
   LOGIN SCREEN
   ============================================================ */

function setupLoginScreen() {
  const form = document.getElementById('login-form');
  const errorEl = document.getElementById('login-error');
  const btn = document.getElementById('login-submit-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userid = document.getElementById('login-userid').value.trim();
    const password = document.getElementById('login-password').value;
    if (!userid || !password) return;

    errorEl.style.display = 'none';
    btn.disabled = true;
    btn.textContent = 'Signing in…';

    try {
      const ok = await attemptLogin(userid, password);
      if (ok) {
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('loading-screen').style.display = 'flex';
        await init();
        startIdleWatcher();
      } else {
        document.getElementById('login-error-msg').textContent = 'Invalid user ID or password.';
        errorEl.style.display = 'flex';
      }
    } catch {
      document.getElementById('login-error-msg').textContent = 'Could not reach server. Check your connection.';
      errorEl.style.display = 'flex';
    }

    btn.disabled = false;
    btn.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">login</span> Sign In';
  });
}

/* ============================================================
   IDLE / AUTO-LOGOUT
   ============================================================ */

const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
let idleTimer = null;

function resetIdleTimer() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    clearLoggedInUser();
    location.reload();
  }, IDLE_TIMEOUT_MS);
}

function startIdleWatcher() {
  ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'].forEach(evt => {
    document.addEventListener(evt, resetIdleTimer, { passive: true });
  });
  resetIdleTimer();
}

/* ============================================================
   KEYBOARD SHORTCUTS
   ============================================================ */

function setupKeyboardShortcuts() {
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeAllModals(); return; }

    const isTyping = e.target.matches('input, textarea, select');
    if (!isTyping && (e.ctrlKey || e.metaKey)) {
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        openAddExpenseModal();
      }
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        navigateTo('expenses');
        setTimeout(() => { const si = document.getElementById('search-input'); if (si) si.focus(); }, 100);
      }
      if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        const themes = ['light', 'dark', 'sage', 'burgundy', 'dustypurple', 'charcoal'];
        const next = themes[(themes.indexOf(appData.settings.theme || 'light') + 1) % themes.length];
        setTheme(next);
      }
    }
  });
}

/* ============================================================
   EVENT LISTENERS
   ============================================================ */

function setupEventListeners() {

  // ── Navigation ──────────────────────────────────────────
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      navigateTo(item.dataset.view);
    });
    item.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigateTo(item.dataset.view); }
    });
  });

  document.querySelectorAll('[data-view]').forEach(btn => {
    if (btn.classList.contains('nav-item')) return;
    btn.addEventListener('click', e => {
      e.preventDefault();
      navigateTo(btn.dataset.view);
    });
  });

  // ── Mobile sidebar ──────────────────────────────────────
  const menuToggle = document.getElementById('menu-toggle');
  const sidebarClose = document.getElementById('sidebar-close');
  const overlay = document.getElementById('sidebar-overlay');
  if (menuToggle) menuToggle.addEventListener('click', toggleSidebar);
  if (sidebarClose) sidebarClose.addEventListener('click', closeSidebar);
  if (overlay) overlay.addEventListener('click', closeSidebar);

  // ── Swipe to open/close sidebar ────────────────────────
  let _swipeStartX = 0;
  let _swipeStartY = 0;
  document.addEventListener('touchstart', e => {
    _swipeStartX = e.touches[0].clientX;
    _swipeStartY = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - _swipeStartX;
    const dy = e.changedTouches[0].clientY - _swipeStartY;
    if (Math.abs(dy) > Math.abs(dx)) return;
    const sidebarEl = document.getElementById('sidebar');
    const isOpen = sidebarEl.classList.contains('open');
    if (!isOpen && _swipeStartX <= 30 && dx > 60) openSidebar();
    else if (isOpen && dx < -60) closeSidebar();
  }, { passive: true });

  // ── Redraw charts on orientation change ────────────────
  window.addEventListener('orientationchange', () => {
    setTimeout(refreshCurrentView, 300);
  });

  // ── Month navigation ────────────────────────────────────
  const monthPrevBtn = document.getElementById('month-prev-btn');
  const monthNextBtn = document.getElementById('month-next-btn');
  if (monthPrevBtn) monthPrevBtn.addEventListener('click', () => navigateMonth(-1));
  if (monthNextBtn) monthNextBtn.addEventListener('click', () => navigateMonth(1));
  const monthTodayBtn = document.getElementById('month-today-btn');
  if (monthTodayBtn) monthTodayBtn.addEventListener('click', () => {
    const today = getCurrentMonthId();
    if (currentMonthId !== today) {
      currentMonthId = today;
      ensureMonth(currentMonthId);
      updateSidebarMonthLabel();
      refreshCurrentView();
    }
  });

  // ── Month picker ─────────────────────────────────────────
  const monthPickerBtn = document.getElementById('month-picker-btn');
  const monthPickerInput = document.getElementById('month-picker-input');
  if (monthPickerBtn && monthPickerInput) {
    monthPickerBtn.addEventListener('click', () => {
      try { monthPickerInput.showPicker(); } catch { monthPickerInput.click(); }
    });
    monthPickerInput.addEventListener('change', () => {
      const val = monthPickerInput.value;
      if (val && val !== currentMonthId) {
        currentMonthId = val;
        ensureMonth(currentMonthId);
        updateSidebarMonthLabel();
        refreshCurrentView();
      }
    });
  }

  // ── Theme picker ─────────────────────────────────────────
  const sidebarThemeBtn = document.getElementById('sidebar-theme-btn');
  const sidebarThemePopup = document.getElementById('sidebar-theme-popup');
  if (sidebarThemeBtn && sidebarThemePopup) {
    sidebarThemeBtn.addEventListener('click', e => {
      e.stopPropagation();
      sidebarThemePopup.hidden = !sidebarThemePopup.hidden;
    });
    sidebarThemePopup.querySelectorAll('.sidebar-theme-option').forEach(opt => {
      opt.addEventListener('click', () => {
        setTheme(opt.dataset.theme);
        sidebarThemePopup.hidden = true;
      });
    });
    document.addEventListener('click', () => { sidebarThemePopup.hidden = true; });
  }

  document.querySelectorAll('.settings-theme-btn').forEach(btn => {
    btn.addEventListener('click', () => setTheme(btn.dataset.theme));
  });

  // ── FAB ─────────────────────────────────────────────────
  const fab = document.getElementById('fab');
  if (fab) fab.addEventListener('click', openAddExpenseModal);

  // ── Back to top ─────────────────────────────────────────
  const backToTopBtn = document.getElementById('back-to-top');
  if (backToTopBtn) {
    window.addEventListener('scroll', () => {
      backToTopBtn.classList.toggle('visible', window.scrollY > 300);
    }, { passive: true });
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ── Dashboard add expense buttons ───────────────────────
  const dashAddBtn = document.getElementById('dash-add-btn');
  if (dashAddBtn) dashAddBtn.addEventListener('click', openAddExpenseModal);

  const setSalaryBtn = document.getElementById('set-salary-btn');
  if (setSalaryBtn) setSalaryBtn.addEventListener('click', openSalaryModal);

  // ── Expenses view ───────────────────────────────────────
  const addExpBtn = document.getElementById('add-expense-btn');
  if (addExpBtn) addExpBtn.addEventListener('click', openAddExpenseModal);

  const expAddEmpty = document.getElementById('expenses-add-btn');
  if (expAddEmpty) expAddEmpty.addEventListener('click', openAddExpenseModal);

  // ── Search ──────────────────────────────────────────────
  const searchInput = document.getElementById('search-input');
  const clearSearch = document.getElementById('clear-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value;
      clearSearch.style.display = searchQuery ? 'flex' : 'none';
      renderExpenses();
    });
  }
  if (clearSearch) {
    clearSearch.addEventListener('click', () => {
      searchQuery = '';
      searchInput.value = '';
      clearSearch.style.display = 'none';
      renderExpenses();
      searchInput.focus();
    });
  }

  // ── Filter reset buttons ────────────────────────────────
  function resetAllExpenseFilters() {
    // Search
    searchQuery = '';
    const searchInput = document.getElementById('search-input');
    const clearSearch = document.getElementById('clear-search');
    if (searchInput) searchInput.value = '';
    if (clearSearch) clearSearch.style.display = 'none';

    // Category
    activeCatFilter = 'all';

    // Unpaid filter
    showUnpaidOnly = false;
    const unpaidToggle = document.getElementById('unpaid-filter-toggle');
    const unpaidLabel = document.getElementById('unpaid-filter-label');
    if (unpaidToggle) unpaidToggle.checked = false;
    if (unpaidLabel) { unpaidLabel.style.color = ''; unpaidLabel.style.fontWeight = ''; }

    renderExpenses();
  }

  function resetBudgetFilters() {
    budgetTimeFilter = 'month';
    renderBudgetPlanner();
  }

  function resetAnalyticsFilters() {
    analyticsMonthId = currentMonthId;
    const anSel = document.getElementById('analytics-month-select');
    if (anSel) anSel.value = analyticsMonthId;
    renderAnalytics();
  }

  function resetTrendsFilters() {
    const now = new Date();
    trendFromMonth = `${now.getFullYear()}-01`;
    trendToMonth = currentMonthId;
    const trFrom = document.getElementById('trends-from-select');
    const trTo = document.getElementById('trends-to-select');
    if (trFrom) trFrom.value = trendFromMonth;
    if (trTo) trTo.value = trendToMonth;
    renderTrends();
  }

  ['reset-cat-filter', 'reset-cat-filter-dropdown'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', resetAllExpenseFilters);
  });

  const resetBudgetBtn = document.getElementById('reset-budget-filter');
  if (resetBudgetBtn) resetBudgetBtn.addEventListener('click', resetBudgetFilters);

  const resetAnalyticsBtn = document.getElementById('reset-analytics-month');
  if (resetAnalyticsBtn) resetAnalyticsBtn.addEventListener('click', resetAnalyticsFilters);

  const resetTrendsBtn = document.getElementById('reset-trends-range');
  if (resetTrendsBtn) resetTrendsBtn.addEventListener('click', resetTrendsFilters);

  // ── Budget period filter tabs ───────────────────────────
  document.querySelectorAll('#view-budget .filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      budgetTimeFilter = tab.dataset.bfilter;
      renderBudgetPlanner();
    });
  });

  const budgetApplyRange = document.getElementById('budget-apply-range');
  if (budgetApplyRange) {
    budgetApplyRange.addEventListener('click', () => {
      budgetRangeFrom = document.getElementById('budget-from-month').value || '';
      budgetRangeTo = document.getElementById('budget-to-month').value || '';
      renderBudgetPlanner();
    });
  }

  // ── Expense form ────────────────────────────────────────
  const expenseForm = document.getElementById('expense-form');
  if (expenseForm) expenseForm.addEventListener('submit', handleExpenseFormSubmit);

  const expNameInput = document.getElementById('exp-name');
  if (expNameInput) {
    expNameInput.addEventListener('focus', checkAmountHint);
    expNameInput.addEventListener('input', () => {
      const guess = guessCategory(expNameInput.value);
      if (guess && appData.categories.includes(guess)) {
        setCategoryValue(guess);
      }
      checkDuplicatesInline();
    });
  }

  const expAmountInput = document.getElementById('exp-amount');
  if (expAmountInput) expAmountInput.addEventListener('input', (e) => {
    const pos = e.target.selectionStart;
    const oldLen = e.target.value.length;
    e.target.value = formatAmountInput(e.target.value);
    const newLen = e.target.value.length;
    e.target.setSelectionRange(pos + (newLen - oldLen), pos + (newLen - oldLen));
    checkDuplicatesInline();
  });

  const expCatBtn = document.getElementById('exp-cat-btn');
  const catDropdown = document.getElementById('cat-search-dropdown');
  const expCatSearch = document.getElementById('exp-cat-search');

  if (expCatBtn && catDropdown) {
    expCatBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = catDropdown.classList.toggle('hidden');
      expCatBtn.setAttribute('aria-expanded', String(!isOpen));
      if (!isOpen) {
        renderCatDropdown('');
        const s = document.getElementById('exp-cat-search');
        if (s) { s.value = ''; setTimeout(() => s.focus(), 30); }
      }
    });
  }

  if (expCatSearch && catDropdown) {
    expCatSearch.addEventListener('input', () => renderCatDropdown(expCatSearch.value));
    expCatSearch.addEventListener('keydown', (e) => {
      const opts = [...catDropdown.querySelectorAll('.cat-search-option')];
      if (!opts.length) return;
      const hlIdx = opts.findIndex(o => o.classList.contains('highlighted'));
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = Math.min((hlIdx < 0 ? 0 : hlIdx) + 1, opts.length - 1);
        opts[next]?.focus(); setCatHighlight(catDropdown, next);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (hlIdx > 0) { opts[hlIdx - 1]?.focus(); setCatHighlight(catDropdown, hlIdx - 1); }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const target = hlIdx >= 0 ? opts[hlIdx] : opts[0];
        if (target) { setCategoryValue(target.dataset.cat); checkDuplicatesInline(); }
      } else if (e.key === 'Escape') {
        setCategoryValue(document.getElementById('exp-category')?.value || '');
      }
    });
  }

  document.addEventListener('click', (e) => {
    if (catDropdown && !catDropdown.classList.contains('hidden')) {
      const wrap = document.querySelector('.cat-search-wrap');
      if (wrap && !wrap.contains(e.target)) {
        catDropdown.classList.add('hidden');
        if (expCatBtn) expCatBtn.setAttribute('aria-expanded', 'false');
      }
    }
  });

  const expDateInput = document.getElementById('exp-date');
  if (expDateInput) {
    expDateInput.addEventListener('change', () => {
      updateExpDateDisplay(expDateInput.value);
      checkDuplicatesInline();
    });
  }

  const dateWrap = document.querySelector('.date-input-wrap');
  if (dateWrap && expDateInput) {
    dateWrap.addEventListener('click', () => {
      try { expDateInput.showPicker(); } catch (e) { expDateInput.click(); }
    });
  }

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => setModeToggle(btn.dataset.mode));
  });

  const expPaidToggle = document.getElementById('exp-paid');
  if (expPaidToggle) expPaidToggle.addEventListener('change', updatePaidLabel);

  const unpaidFilterToggle = document.getElementById('unpaid-filter-toggle');
  if (unpaidFilterToggle) unpaidFilterToggle.addEventListener('change', () => {
    showUnpaidOnly = unpaidFilterToggle.checked;
    const label = document.getElementById('unpaid-filter-label');
    if (label) {
      label.style.color = showUnpaidOnly ? 'var(--color-danger)' : '';
      label.style.fontWeight = showUnpaidOnly ? '600' : '';
    }
    renderExpenses();
  });

  const expViewToggle = document.getElementById('expense-view-toggle');
  if (expViewToggle) expViewToggle.addEventListener('click', () => {
    expenseViewMode = expenseViewMode === 'list' ? 'tile' : 'list';
    localStorage.setItem('expenseViewMode', expenseViewMode);
    renderExpenses();
  });

  const fuelViewToggle = document.getElementById('fuel-view-toggle');
  if (fuelViewToggle) fuelViewToggle.addEventListener('click', () => {
    fuelViewMode = fuelViewMode === 'fills' ? 'monthly' : 'fills';
    localStorage.setItem('fuelViewMode', fuelViewMode);
    renderFuel();
  });

  const catScrollBtn = document.getElementById('cat-chips-scroll-btn');
  if (catScrollBtn) catScrollBtn.addEventListener('click', () => {
    const bar = document.getElementById('cat-chips-bar');
    if (bar) bar.scrollBy({ left: 160, behavior: 'smooth' });
  });

  const sortDateBtn = document.getElementById('sort-date-btn');
  if (sortDateBtn) sortDateBtn.addEventListener('click', () => {
    expenseSortDir = expenseSortDir === 'desc' ? 'asc' : 'desc';
    renderExpenses();
  });

  const expCancelBtn = document.getElementById('expense-cancel-btn');
  if (expCancelBtn) expCancelBtn.addEventListener('click', () => closeModal('modal-expense'));

  const expCloseBtn = document.getElementById('expense-modal-close');
  if (expCloseBtn) expCloseBtn.addEventListener('click', () => closeModal('modal-expense'));

  const addAnotherBtn = document.getElementById('expense-add-another-btn');
  if (addAnotherBtn) addAnotherBtn.addEventListener('click', handleAddAnother);

  // ── Duplicate warning modal ──────────────────────────────
  const dupCancelBtn = document.getElementById('dup-cancel-btn');
  const dupProceedBtn = document.getElementById('dup-proceed-btn');
  if (dupCancelBtn) dupCancelBtn.addEventListener('click', () => {
    closeModal('modal-dup');
    _pendingExpenseSave = null;
  });
  if (dupProceedBtn) dupProceedBtn.addEventListener('click', () => {
    closeModal('modal-dup');
    if (_pendingExpenseSave) { _pendingExpenseSave(); _pendingExpenseSave = null; }
  });

  // ── View expense modal ───────────────────────────────────
  const viewExpenseCloseBtn = document.getElementById('view-expense-close-btn');
  const viewExpenseEditBtn = document.getElementById('view-expense-edit-btn');
  if (viewExpenseCloseBtn) viewExpenseCloseBtn.addEventListener('click', () => closeModal('modal-view-expense'));
  if (viewExpenseEditBtn) viewExpenseEditBtn.addEventListener('click', () => {
    closeModal('modal-view-expense');
    if (viewExpenseId) openEditExpenseModal(viewExpenseId);
  });

  // ── Delete modal ────────────────────────────────────────
  const deleteCancelBtn = document.getElementById('delete-cancel-btn');
  const deleteConfirmBtn = document.getElementById('delete-confirm-btn');
  if (deleteCancelBtn) deleteCancelBtn.addEventListener('click', () => closeModal('modal-delete'));
  if (deleteConfirmBtn) deleteConfirmBtn.addEventListener('click', handleDeleteConfirm);

  // ── Salary modal ────────────────────────────────────────
  const salarySkipBtn = document.getElementById('salary-skip-btn');
  const salarySaveBtn = document.getElementById('salary-save-btn');
  const salaryInput = document.getElementById('salary-input');
  if (salarySkipBtn) salarySkipBtn.addEventListener('click', () => closeModal('modal-salary'));
  if (salarySaveBtn) salarySaveBtn.addEventListener('click', handleSalarySave);
  if (salaryInput) salaryInput.addEventListener('keydown', e => { if (e.key === 'Enter') handleSalarySave(); });

  // ── Settings: currency ──────────────────────────────────
  const curSel = document.getElementById('settings-currency');
  if (curSel) {
    curSel.addEventListener('change', () => {
      appData.settings.currency = curSel.value;
      syncSettings();
      updateCurrencyPrefixes();
      refreshCurrentView();
      showToast(`Currency set to ${curSel.value}`, 'success', 2000);
    });
  }

  // ── Settings: default salary ────────────────────────────
  const saveDefSalaryBtn = document.getElementById('save-default-salary');
  if (saveDefSalaryBtn) {
    saveDefSalaryBtn.addEventListener('click', () => {
      const val = parseFloat(document.getElementById('settings-default-salary').value);
      if (isNaN(val) || val < 0) { showToast('Enter a valid salary.', 'warning'); return; }
      appData.settings.defaultSalary = val;
      syncSettings();
      showToast('Default salary saved!', 'success', 2000);
    });
  }

  // ── Settings: categories ────────────────────────────────
  const addCatBtn = document.getElementById('add-cat-btn');
  const newCatInput = document.getElementById('new-cat-input');
  if (addCatBtn) addCatBtn.addEventListener('click', () => {
    if (editingCatName) updateCategory(); else addCategory(newCatInput.value);
  });
  const cancelCatEditBtn = document.getElementById('cancel-cat-edit-btn');
  if (cancelCatEditBtn) cancelCatEditBtn.addEventListener('click', cancelEditCategory);
  if (newCatInput) {
    newCatInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); if (editingCatName) updateCategory(); else addCategory(newCatInput.value); }
    });
    newCatInput.addEventListener('input', updateCatPickerPreview);
  }

  // ── Settings: export / import / reset ───────────────────
  const exportBtn = document.getElementById('export-btn');
  const importBtn = document.getElementById('import-btn');
  const importFile = document.getElementById('import-file');
  if (exportBtn) exportBtn.addEventListener('click', exportBackup);
  if (importBtn) importBtn.addEventListener('click', () => importFile.click());
  if (importFile) importFile.addEventListener('change', e => {
    importBackup(e.target.files[0]);
    e.target.value = '';
  });

  // ── "Where Did It Go?" search view ──────────────────────
  const wdigSearchInput = document.getElementById('wdig-search-input');
  const wdigClearSearch = document.getElementById('wdig-clear-search');
  if (wdigSearchInput) {
    wdigSearchInput.addEventListener('input', () => {
      wdigQuery = wdigSearchInput.value;
      if (wdigClearSearch) wdigClearSearch.style.display = wdigQuery ? 'flex' : 'none';
      renderSearchView();
    });
  }
  if (wdigClearSearch) {
    wdigClearSearch.addEventListener('click', () => {
      wdigQuery = '';
      if (wdigSearchInput) { wdigSearchInput.value = ''; wdigSearchInput.focus(); }
      wdigClearSearch.style.display = 'none';
      renderSearchView();
    });
  }

  const wdigPresetSelect = document.getElementById('wdig-preset-select');
  if (wdigPresetSelect) {
    wdigPresetSelect.addEventListener('change', () => {
      wdigPreset = wdigPresetSelect.value;
      renderSearchView();
    });
  }

  const wdigSortFieldBtn = document.getElementById('wdig-sort-field-btn');
  if (wdigSortFieldBtn) {
    wdigSortFieldBtn.addEventListener('click', () => {
      wdigSortField = wdigSortField === 'date' ? 'amount' : 'date';
      renderSearchView();
    });
  }

  const wdigSortBtn = document.getElementById('wdig-sort-btn');
  if (wdigSortBtn) {
    wdigSortBtn.addEventListener('click', () => {
      wdigSortDir = wdigSortDir === 'desc' ? 'asc' : 'desc';
      renderSearchView();
    });
  }

  const wdigViewToggle = document.getElementById('wdig-view-toggle');
  if (wdigViewToggle) {
    wdigViewToggle.addEventListener('click', () => {
      wdigViewMode = wdigViewMode === 'detail' ? 'monthly' : 'detail';
      renderSearchView();
    });
  }

  const wdigApplyBtn = document.getElementById('wdig-apply-btn');
  if (wdigApplyBtn) {
    wdigApplyBtn.addEventListener('click', () => {
      wdigDateFrom = document.getElementById('wdig-date-from').value || null;
      wdigDateTo = document.getElementById('wdig-date-to').value || null;
      renderSearchView();
    });
  }

  const wdigResetCat = document.getElementById('wdig-reset-cat');
  if (wdigResetCat) {
    wdigResetCat.addEventListener('click', () => {
      wdigCategory = 'all';
      renderSearchView();
    });
  }

  const wdigUnpaidToggle = document.getElementById('wdig-unpaid-toggle');
  if (wdigUnpaidToggle) {
    wdigUnpaidToggle.addEventListener('change', () => {
      wdigUnpaidOnly = wdigUnpaidToggle.checked;
      renderSearchView();
    });
  }

  // ── Logout ──────────────────────────────────────────────
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) logoutBtn.addEventListener('click', () => {
    clearLoggedInUser();
    location.reload();
  });

  // ── Budget Planner ──────────────────────────────────────
  const budgetSaveBtn = document.getElementById('budget-save-btn');
  const budgetResetBtn = document.getElementById('budget-reset-btn');
  if (budgetSaveBtn) budgetSaveBtn.addEventListener('click', saveBudgetAllocations);
  if (budgetResetBtn) budgetResetBtn.addEventListener('click', resetBudgetAllocations);

  // ── Analytics: month select ─────────────────────────────
  const anMonthSel = document.getElementById('analytics-month-select');
  if (anMonthSel) {
    anMonthSel.addEventListener('change', () => {
      analyticsMonthId = anMonthSel.value;
      renderAnalytics();
    });
  }

  // ── Trends: month range selects ─────────────────────────
  const trFromSel = document.getElementById('trends-from-select');
  const trToSel = document.getElementById('trends-to-select');
  if (trFromSel) {
    trFromSel.addEventListener('change', () => {
      trendFromMonth = trFromSel.value;
      if (trendFromMonth > trendToMonth) { trendToMonth = trendFromMonth; }
      renderTrends();
    });
  }
  if (trToSel) {
    trToSel.addEventListener('change', () => {
      trendToMonth = trToSel.value;
      if (trendToMonth < trendFromMonth) { trendFromMonth = trendToMonth; }
      renderTrends();
    });
  }

  // ── Modal overlay close on backdrop click ───────────────
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay && overlay.id !== 'modal-expense' && overlay.id !== 'modal-dup') closeAllModals();
    });
  });

  // ── Window resize: redraw charts ────────────────────────
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (currentView === 'analytics') renderAnalytics();
    }, 200);
  });
}

/* ============================================================
   INITIALIZATION
   ============================================================ */

async function init() {
  // Fetch data from Supabase — loading screen stays visible until this resolves
  try {
    appData = await loadData();
  } catch {
    appData = deepClone(DEFAULT_DATA);
  }

  // Set up current month
  currentMonthId = getCurrentMonthId();
  analyticsMonthId = currentMonthId;
  const _now = new Date();
  trendFromMonth = `${_now.getFullYear()}-01`;
  trendToMonth = currentMonthId;

  // Ensure current month exists with fixed expenses copied
  ensureMonth(currentMonthId);

  // Apply saved theme early so the UI doesn't flash light mode
  applyTheme(appData.settings.theme);

  // Hide loading screen with a fade
  const loadingEl = document.getElementById('loading-screen');
  if (loadingEl) {
    loadingEl.style.opacity = '0';
    setTimeout(() => { loadingEl.style.display = 'none'; }, 290);
  }



  // Update month labels (sidebar chip + nav bar)
  updateSidebarMonthLabel();

  // Update currency prefixes
  updateCurrencyPrefixes();

  // Set up all event listeners
  setupEventListeners();

  // Set up keyboard shortcuts
  setupKeyboardShortcuts();

  // Show logged-in user in settings
  const useridDisplay = document.getElementById('settings-userid-display');
  if (useridDisplay) useridDisplay.textContent = getLoggedInUser() || '—';

  // Show offline banner if Supabase was unreachable on load
  const offlineBanner = document.getElementById('cloud-offline-banner');
  if (offlineBanner) offlineBanner.style.display = cloudAvailable ? 'none' : 'flex';

  // Render initial view
  navigateTo('dashboard');

  // Prompt for salary if not set for current month
  const month = appData.months[currentMonthId];
  if (!month.salarySet || month.salary === 0) {
    setTimeout(() => { openSalaryModal(); }, 600);
  }

}

// Boot the application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  if (getLoggedInUser()) {
    init();
    startIdleWatcher();
  } else {
    document.getElementById('loading-screen').style.display = 'none';
    document.getElementById('login-screen').style.display = 'flex';
    setupLoginScreen();
  }
});
