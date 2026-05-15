var members = JSON.parse(localStorage.getItem('splitr_members')) || [];
var expenses = JSON.parse(localStorage.getItem('splitr_expenses')) || [];

function saveData() {
  localStorage.setItem('splitr_members', JSON.stringify(members));
  localStorage.setItem('splitr_expenses', JSON.stringify(expenses));
}

function showTab(tabName) {
  var contents = document.querySelectorAll('.tab-content');
  for (var i = 0; i < contents.length; i++) {
    contents[i].classList.remove('active');
  }
  var tabs = document.querySelectorAll('.tab');
  for (var i = 0; i < tabs.length; i++) {
    tabs[i].classList.remove('active');
  }
  document.getElementById('tab-' + tabName).classList.add('active');
  event.target.classList.add('active');
  if (tabName === 'balances') renderBalances();
  if (tabName === 'settle') renderSettle();
  if (tabName === 'expenses') renderExpenseForm();
  if (tabName === 'members') renderStats();
}

function addMember() {
  var input = document.getElementById('member-name');
  var name = input.value.trim();
  if (!name) {
    showToast('Please enter a name');
    return;
  }
  for (var i = 0; i < members.length; i++) {
    if (members[i].toLowerCase() === name.toLowerCase()) {
      showToast('Member already exists!');
      return;
    }
  }
  members.push(name);
  saveData();
  input.value = '';
  renderMemberList();
  renderExpenseForm();
  renderStats();
  showToast(name + ' added!');
}

function removeMember(name) {
  if (members.length <= 1) {
    showToast('Need at least 1 member');
    return;
  }
  var hasExpense = false;
  for (var i = 0; i < expenses.length; i++) {
    if (expenses[i].paidBy === name) {
      hasExpense = true;
      break;
    }
  }
  if (hasExpense) {
    showToast('Cannot remove: ' + name + ' has paid expenses');
    return;
  }
  members = members.filter(function(m) { return m !== name; });
  for (var i = 0; i < expenses.length; i++) {
    expenses[i].splitAmong = expenses[i].splitAmong.filter(function(m) { return m !== name; });
  }
  saveData();
  renderMemberList();
  renderExpenseForm();
  renderStats();
  showToast(name + ' removed');
}

function renderMemberList() {
  var el = document.getElementById('member-list-display');
  if (members.length === 0) {
    el.innerHTML = '<div class="empty"><div style="font-size:36px">👤</div><p>No members yet. Add some above!</p></div>';
    return;
  }
  var html = '<div class="member-list">';
  for (var i = 0; i < members.length; i++) {
    var name = members[i];
    html += '<div class="member-tag">';
    html += getAvatar(name, i);
    html += ' ' + name;
    html += ' <button onclick="removeMember(\'' + name + '\')" title="Remove">×</button>';
    html += '</div>';
  }
  html += '</div>';
  el.innerHTML = html;
}

function renderExpenseForm() {
  var payerSelect = document.getElementById('exp-payer');
  payerSelect.innerHTML = '<option value="">-- Select who paid --</option>';
  for (var i = 0; i < members.length; i++) {
    payerSelect.innerHTML += '<option value="' + members[i] + '">' + members[i] + '</option>';
  }
  var checkboxDiv = document.getElementById('split-checkboxes');
  if (members.length === 0) {
    checkboxDiv.innerHTML = '<span class="text-muted">Add members first</span>';
    return;
  }
  var html = '';
  for (var i = 0; i < members.length; i++) {
    var name = members[i];
    html += '<label class="checkbox-label checked" id="chk-label-' + i + '">';
    html += '<input type="checkbox" checked onchange="updateCheckboxStyle(this, ' + i + ')" value="' + name + '" />';
    html += name;
    html += '</label>';
  }
  checkboxDiv.innerHTML = html;
}

function updateCheckboxStyle(checkbox, index) {
  var label = document.getElementById('chk-label-' + index);
  if (checkbox.checked) {
    label.classList.add('checked');
  } else {
    label.classList.remove('checked');
  }
}

function addExpense() {
  var desc = document.getElementById('exp-desc').value.trim();
  var amount = parseFloat(document.getElementById('exp-amount').value);
  var category = document.getElementById('exp-category').value;
  var paidBy = document.getElementById('exp-payer').value;
  var checkboxes = document.querySelectorAll('#split-checkboxes input[type="checkbox"]');
  var splitAmong = [];
  for (var i = 0; i < checkboxes.length; i++) {
    if (checkboxes[i].checked) {
      splitAmong.push(checkboxes[i].value);
    }
  }
  if (!desc) { showToast('Please enter a description'); return; }
  if (!amount || amount <= 0) { showToast('Please enter a valid amount'); return; }
  if (!paidBy) { showToast('Please select who paid'); return; }
  if (splitAmong.length === 0) { showToast('Select at least 1 person to split with'); return; }
  var expense = {
    id: Date.now(),
    description: desc,
    amount: amount,
    category: category,
    paidBy: paidBy,
    splitAmong: splitAmong,
    date: new Date().toLocaleDateString()
  };
  expenses.push(expense);
  saveData();
  document.getElementById('exp-desc').value = '';
  document.getElementById('exp-amount').value = '';
  renderExpenseList();
  renderStats();
  showToast('Expense added!');
}

function removeExpense(id) {
  expenses = expenses.filter(function(e) { return e.id !== id; });
  saveData();
  renderExpenseList();
  renderStats();
  showToast('Expense removed');
}

function renderExpenseList() {
  var el = document.getElementById('expense-list-display');
  if (expenses.length === 0) {
    el.innerHTML = '<div class="empty"><div style="font-size:36px">🧾</div><p>No expenses yet. Add one above!</p></div>';
    return;
  }
  var catEmoji = { food: '🍕', transport: '🚕', accommodation: '🏨', entertainment: '🎉', other: '📦' };
  var html = '';
  for (var i = expenses.length - 1; i >= 0; i--) {
    var e = expenses[i];
    var perPerson = (e.amount / e.splitAmong.length).toFixed(2);
    var emoji = catEmoji[e.category] || '📦';
    html += '<div class="expense-item">';
    html += '<div class="expense-icon cat-' + e.category + '">' + emoji + '</div>';
    html += '<div class="expense-info">';
    html += '<div class="expense-title">' + e.description + '</div>';
    html += '<div class="expense-meta">' + e.paidBy + ' paid · ₹' + perPerson + '/person · ' + e.splitAmong.join(', ') + ' · ' + e.date + '</div>';
    html += '</div>';
    html += '<div class="expense-amount">₹' + e.amount.toFixed(2) + '</div>';
    html += '<button class="btn btn-danger btn-sm" style="margin-left:8px" onclick="removeExpense(' + e.id + ')">✕</button>';
    html += '</div>';
  }
  el.innerHTML = html;
}

function calculateBalances() {
  var balances = {};
  for (var i = 0; i < members.length; i++) {
    balances[members[i]] = 0;
  }
  for (var i = 0; i < expenses.length; i++) {
    var e = expenses[i];
    var share = e.amount / e.splitAmong.length;
    balances[e.paidBy] = (balances[e.paidBy] || 0) + e.amount;
    for (var j = 0; j < e.splitAmong.length; j++) {
      var person = e.splitAmong[j];
      balances[person] = (balances[person] || 0) - share;
    }
  }
  return balances;
}

function renderBalances() {
  var balances = calculateBalances();
  var balanceCards = document.getElementById('balance-cards');
  var breakdownEl = document.getElementById('breakdown-list');
  if (members.length === 0) {
    balanceCards.innerHTML = '<div class="card" style="grid-column:1/-1"><div class="empty"><div style="font-size:36px">⚖️</div><p>Add members and expenses to see balances.</p></div></div>';
    breakdownEl.innerHTML = '<div class="empty"><p>No expenses to show.</p></div>';
    return;
  }
  var cardsHtml = '';
  for (var i = 0; i < members.length; i++) {
    var name = members[i];
    var bal = balances[name] || 0;
    var cls = bal > 0.01 ? 'positive' : bal < -0.01 ? 'negative' : 'neutral';
    var label = bal > 0.01 ? 'gets back' : bal < -0.01 ? 'owes' : 'settled';
    var sign = bal > 0.01 ? '+' : '';
    cardsHtml += '<div class="balance-card ' + cls + '">';
    cardsHtml += getAvatar(name, i) + ' ';
    cardsHtml += '<div class="balance-name">' + name + '</div>';
    cardsHtml += '<div class="balance-amount">' + sign + '₹' + Math.abs(bal).toFixed(2) + '</div>';
    cardsHtml += '<div class="balance-label">' + label + '</div>';
    cardsHtml += '</div>';
  }
  balanceCards.innerHTML = cardsHtml;
  if (expenses.length === 0) {
    breakdownEl.innerHTML = '<div class="empty"><p>No expenses to show.</p></div>';
    return;
  }
  var bkHtml = '';
  for (var i = expenses.length - 1; i >= 0; i--) {
    var e = expenses[i];
    var share = (e.amount / e.splitAmong.length).toFixed(2);
    bkHtml += '<div class="expense-item">';
    bkHtml += '<div class="expense-info">';
    bkHtml += '<div class="expense-title">' + e.description + '</div>';
    bkHtml += '<div class="expense-meta">Paid by <strong>' + e.paidBy + '</strong> · ₹' + share + ' each for: ' + e.splitAmong.join(', ') + '</div>';
    bkHtml += '</div>';
    bkHtml += '<div class="expense-amount">₹' + e.amount.toFixed(2) + '</div>';
    bkHtml += '</div>';
  }
  breakdownEl.innerHTML = bkHtml;
}

function renderSettle() {
  var el = document.getElementById('settle-list');
  var balances = calculateBalances();
  if (members.length === 0 || expenses.length === 0) {
    el.innerHTML = '<div class="empty"><div style="font-size:36px">🎉</div><p>Everyone is settled up!</p></div>';
    return;
  }
  var creditors = [];
  var debtors = [];
  for (var name in balances) {
    var bal = balances[name];
    if (bal > 0.01) {
      creditors.push({ name: name, amount: bal });
    } else if (bal < -0.01) {
      debtors.push({ name: name, amount: -bal });
    }
  }
  if (creditors.length === 0) {
    el.innerHTML = '<div class="empty"><div style="font-size:36px">🎉</div><p>Everyone is settled up!</p></div>';
    return;
  }
  creditors.sort(function(a, b) { return b.amount - a.amount; });
  debtors.sort(function(a, b) { return b.amount - a.amount; });
  var transactions = [];
  var c = 0;
  var d = 0;
  while (c < creditors.length && d < debtors.length) {
    var pay = Math.min(creditors[c].amount, debtors[d].amount);
    transactions.push({ from: debtors[d].name, to: creditors[c].name, amount: pay });
    creditors[c].amount -= pay;
    debtors[d].amount -= pay;
    if (creditors[c].amount < 0.01) c++;
    if (debtors[d].amount < 0.01) d++;
  }
  if (transactions.length === 0) {
    el.innerHTML = '<div class="empty"><div style="font-size:36px">🎉</div><p>Everyone is settled up!</p></div>';
    return;
  }
  var html = '';
  for (var i = 0; i < transactions.length; i++) {
    var t = transactions[i];
    var fi = members.indexOf(t.from);
    var ti = members.indexOf(t.to);
    html += '<div class="settle-item">';
    html += getAvatar(t.from, fi);
    html += '<strong>' + t.from + '</strong>';
    html += '<span class="settle-arrow">→</span>';
    html += '<strong>' + t.to + '</strong>';
    html += getAvatar(t.to, ti);
    html += '<span class="settle-amount">₹' + t.amount.toFixed(2) + '</span>';
    html += '</div>';
  }
  el.innerHTML = html;
}

function renderStats() {
  document.getElementById('stat-members').textContent = members.length;
  document.getElementById('stat-expenses').textContent = expenses.length;
  var total = 0;
  for (var i = 0; i < expenses.length; i++) {
    total += expenses[i].amount;
  }
  document.getElementById('stat-total').textContent = '₹' + total.toFixed(0);
}

var avatarColors = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#dc2626', '#7c3aed', '#db2777', '#ea580c'];

function getAvatar(name, index) {
  var color = avatarColors[index % avatarColors.length];
  var initial = name.charAt(0).toUpperCase();
  return '<span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:' + color + ';color:white;font-size:12px;font-weight:700;flex-shrink:0">' + initial + '</span>';
}

function resetAll() {
  if (!confirm('Are you sure? This will delete all members and expenses.')) return;
  members = [];
  expenses = [];
  saveData();
  renderMemberList();
  renderExpenseForm();
  renderExpenseList();
  renderStats();
  renderBalances();
  renderSettle();
  showToast('Reset done');
}

var toastTimer = null;

function showToast(message) {
  var toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function() {
    toast.classList.remove('show');
  }, 2500);
}

renderMemberList();
renderExpenseForm();
renderExpenseList();
renderStats();
