/**
 * MotoCare App Controller Logic
 * Integrates LocalStorage data, UI interactions, modals, and the AI Diagnostics Engine.
 */

// Maintenance Intervals definition (in kilometers)
const SERVICE_INTERVALS = {
  oli_mesin: { name: 'Oli Mesin', interval: 3000, desc: 'Pelumasan mesin utama' },
  busi: { name: 'Busi Motor', interval: 6000, desc: 'Sistem pengapian pembakaran' },
  kampas_rem: { name: 'Kampas Rem', interval: 10000, desc: 'Keamanan pengereman roda' },
  vbelt_rantai: { name: 'V-Belt / Rantai', interval: 20000, desc: 'Transmisi penyalur tenaga' },
  oli_gardan: { name: 'Oli Gardan (Matic)', interval: 10000, desc: 'Gigi transmisi otomatis', maticOnly: true }
};

// Initial state / Local Storage Setup
let state = {
  bikes: [], // list of motorcycles { id, brand, model, year, transmission, mileage }
  activeBikeId: null,
  serviceHistory: [], // list of services done { id, bikeId, partKey, mileage, cost, date }
  diagnosisHistory: [] // list of saved diagnoses { id, bikeId, title, severity, date }
};

// UI DOM references
const dom = {
  tabs: document.querySelectorAll('.tab-item'),
  contents: document.querySelectorAll('.tab-content'),
  activeBikeName: document.getElementById('active-bike-name'),
  
  // Dashboard
  progressCircle: document.querySelector('.progress-circle'),
  percentText: document.querySelector('.percent'),
  summaryText: document.querySelector('.status-summary-text'),
  odoText: document.getElementById('odo-text'),
  statRemindersCount: document.getElementById('stat-reminders-count'),
  statHealthScore: document.getElementById('stat-health-score'),
  statActiveBike: document.getElementById('stat-active-bike'),
  statOdoText: document.getElementById('stat-odo'),
  upcomingAlertsList: document.getElementById('upcoming-alerts-list'),
  
  // Diagnostics
  chatMessages: document.getElementById('chat-messages'),
  chatOptions: document.getElementById('chat-options'),
  
  // Reminders List
  remindersList: document.getElementById('reminders-list'),
  
  // Garage
  garageBikesList: document.getElementById('garage-bikes-list'),
  
  // Modals
  modalBike: document.getElementById('modal-add-bike'),
  modalOdo: document.getElementById('modal-update-odo'),
  modalService: document.getElementById('modal-add-service'),
  modalHistory: document.getElementById('modal-history-logs'),
  
  // Forms & Inputs
  formBike: document.getElementById('form-add-bike'),
  formOdo: document.getElementById('form-update-odo'),
  formService: document.getElementById('form-add-service'),
  inputServicePart: document.getElementById('service-part-select'),
  historyLogsContainer: document.getElementById('history-logs-container'),
  historyTitle: document.getElementById('history-title')
};

// Instantiate Diagnostics System
let diagnosticsSession = null;

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setupEventListeners();
  
  // Render App based on initial state
  if (state.bikes.length === 0) {
    // Force open garage and show add bike modal if no bikes exist
    switchTab('garage');
    openModal(dom.modalBike);
  } else {
    if (!state.activeBikeId) {
      state.activeBikeId = state.bikes[0].id;
      saveState();
    }
    switchTab('dashboard');
    updateAppView();
  }
});

// Load data from LocalStorage
function loadData() {
  const saved = localStorage.getItem('motocare_state');
  if (saved) {
    try {
      state = JSON.parse(saved);
    } catch (e) {
      console.error('Error parsing local storage state, using defaults.', e);
    }
  }
}

// Save state to LocalStorage
function saveState() {
  localStorage.setItem('motocare_state', JSON.stringify(state));
}

// Global Event Listeners
function setupEventListeners() {
  // Navigation tabs
  dom.tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.getAttribute('data-tab');
      switchTab(tabName);
    });
  });

  // Odometer Modal trigger
  document.getElementById('btn-trigger-odo').addEventListener('click', () => {
    if (!state.activeBikeId) return alert('Silakan tambah motor terlebih dahulu di tab Garasi.');
    const activeBike = getActiveBike();
    document.getElementById('input-odo-current').value = activeBike.mileage;
    openModal(dom.modalOdo);
  });

  // Add Service Modal trigger
  document.getElementById('btn-trigger-service').addEventListener('click', () => {
    if (!state.activeBikeId) return alert('Silakan tambah motor terlebih dahulu.');
    populateServiceSelectOptions();
    openModal(dom.modalService);
  });

  // Add Custom Reminder from Tab Reminders
  document.getElementById('btn-add-service-log').addEventListener('click', () => {
    if (!state.activeBikeId) return alert('Silakan tambah motor terlebih dahulu.');
    populateServiceSelectOptions();
    openModal(dom.modalService);
  });

  // View Logs Modal trigger
  document.getElementById('btn-view-logs').addEventListener('click', () => {
    showHistoryLogs('service');
  });

  // View Diagnosis Logs
  document.getElementById('btn-view-diagnosis-logs').addEventListener('click', () => {
    showHistoryLogs('diagnosis');
  });

  // Modal close buttons
  document.querySelectorAll('.modal-close-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const modal = e.target.closest('.modal-overlay');
      closeModal(modal);
    });
  });

  // Forms Submissions
  dom.formBike.addEventListener('submit', handleAddBike);
  dom.formOdo.addEventListener('submit', handleUpdateOdo);
  dom.formService.addEventListener('submit', handleAddService);
  
  // Header active pill clicks - triggers Garage view
  document.getElementById('header-bike-pill').addEventListener('click', () => {
    switchTab('garage');
  });
}

// Helpers for Active Bike
function getActiveBike() {
  return state.bikes.find(b => b.id === state.activeBikeId);
}

// Tab switcher logic
function switchTab(tabName) {
  dom.tabs.forEach(t => {
    t.classList.toggle('active', t.getAttribute('data-tab') === tabName);
  });
  dom.contents.forEach(c => {
    c.classList.toggle('active', c.id === `${tabName}-tab`);
  });

  if (tabName === 'diagnostics') {
    initDiagnosticsChat();
  }

  // Reload views if active
  if (tabName === 'dashboard' || tabName === 'reminders' || tabName === 'garage') {
    updateAppView();
  }
}

// Modals controller
function openModal(modal) {
  modal.classList.add('active');
}

function closeModal(modal) {
  modal.classList.remove('active');
}

// Form Handlers
function handleAddBike(e) {
  e.preventDefault();
  const brand = document.getElementById('bike-brand').value.trim();
  const model = document.getElementById('bike-model').value.trim();
  const year = document.getElementById('bike-year').value;
  const transmission = document.getElementById('bike-trans').value;
  const mileage = parseInt(document.getElementById('bike-mileage').value) || 0;

  if (!brand || !model || !year || !mileage) {
    alert('Mohon isi semua bidang formulir.');
    return;
  }

  const newBike = {
    id: 'bike_' + Date.now(),
    brand,
    model,
    year,
    transmission,
    mileage
  };

  state.bikes.push(newBike);
  state.activeBikeId = newBike.id;
  saveState();
  
  dom.formBike.reset();
  closeModal(dom.modalBike);
  updateAppView();
  switchTab('dashboard');
}

function handleUpdateOdo(e) {
  e.preventDefault();
  const newMileage = parseInt(document.getElementById('input-odo-current').value);
  const activeBike = getActiveBike();

  if (newMileage < activeBike.mileage) {
    alert('Odometer baru tidak boleh lebih kecil dari odometer saat ini!');
    return;
  }

  activeBike.mileage = newMileage;
  saveState();

  closeModal(dom.modalOdo);
  updateAppView();
}

function handleAddService(e) {
  e.preventDefault();
  const partKey = dom.inputServicePart.value;
  const cost = parseInt(document.getElementById('service-cost').value) || 0;
  const date = document.getElementById('service-date').value || new Date().toISOString().split('T')[0];
  const mileage = parseInt(document.getElementById('service-mileage').value) || getActiveBike().mileage;

  const newService = {
    id: 'srv_' + Date.now(),
    bikeId: state.activeBikeId,
    partKey,
    mileage,
    cost,
    date
  };

  state.serviceHistory.push(newService);
  saveState();

  dom.formService.reset();
  closeModal(dom.modalService);
  updateAppView();
}

// Populate dropdown for service modal based on active bike transmission
function populateServiceSelectOptions() {
  dom.inputServicePart.innerHTML = '';
  const bike = getActiveBike();
  if (!bike) return;

  for (const [key, part] of Object.entries(SERVICE_INTERVALS)) {
    if (part.maticOnly && bike.transmission !== 'matic') continue;
    const option = document.createElement('option');
    option.value = key;
    option.textContent = `${part.name} (Tiap ${part.interval} KM)`;
    dom.inputServicePart.appendChild(option);
  }
  
  // Set default mileage value in form
  document.getElementById('service-mileage').value = bike.mileage;
}

// CALCULATE DETAILED SERVICE PROGRESS
function getServiceProgress() {
  const activeBike = getActiveBike();
  if (!activeBike) return [];

  const progress = [];

  for (const [key, part] of Object.entries(SERVICE_INTERVALS)) {
    // Filter matic parts
    if (part.maticOnly && activeBike.transmission !== 'matic') continue;

    // Find latest service log for this part
    const logs = state.serviceHistory
      .filter(h => h.bikeId === activeBike.id && h.partKey === key)
      .sort((a, b) => b.mileage - a.mileage);

    const lastServiceMileage = logs.length > 0 ? logs[0].mileage : 0;
    const kmPassed = activeBike.mileage - lastServiceMileage;
    
    // Safety check for negative subtraction
    const actualKmPassed = Math.max(0, kmPassed);
    const kmRemaining = Math.max(0, part.interval - actualKmPassed);
    
    // Percent completed towards service threshold
    let pct = (actualKmPassed / part.interval) * 100;
    pct = Math.min(100, Math.max(0, pct)); // bound 0-100%

    // Calculate urgency status
    let status = 'ok';
    if (pct >= 90) {
      status = 'danger';
    } else if (pct >= 70) {
      status = 'warn';
    }

    progress.push({
      key,
      name: part.name,
      desc: part.desc,
      interval: part.interval,
      lastServiceMileage,
      actualKmPassed,
      kmRemaining,
      percent: Math.round(pct),
      status
    });
  }

  return progress;
}

// UPDATE CORE VIEWS
function updateAppView() {
  const activeBike = getActiveBike();
  if (!activeBike) {
    dom.activeBikeName.textContent = 'No Motor';
    return;
  }

  // Update header and static text
  const bikeDisplayName = `${activeBike.brand} ${activeBike.model}`;
  dom.activeBikeName.textContent = bikeDisplayName;
  if (dom.statActiveBike) dom.statActiveBike.textContent = bikeDisplayName;
  
  const mileageFormatted = activeBike.mileage.toLocaleString('id-ID') + ' KM';
  if (dom.odoText) dom.odoText.textContent = mileageFormatted;
  if (dom.statOdoText) dom.statOdoText.textContent = mileageFormatted;

  // Calculate Progress for all items
  const progressList = getServiceProgress();
  
  // Overall health score: average of (100 - item percent)
  const healthSum = progressList.reduce((acc, item) => acc + (100 - item.percent), 0);
  const healthScore = progressList.length > 0 ? Math.round(healthSum / progressList.length) : 100;
  
  if (dom.statHealthScore) dom.statHealthScore.textContent = healthScore + '%';
  
  // Urgency list
  const dangerItems = progressList.filter(item => item.status === 'danger');
  const warnItems = progressList.filter(item => item.status === 'warn');
  const totalAlerts = dangerItems.length + warnItems.length;

  if (dom.statRemindersCount) dom.statRemindersCount.textContent = totalAlerts;

  // Render status ring on Dashboard
  updateStatusRing(healthScore, totalAlerts);

  // Render Alerts List on Dashboard
  renderDashboardAlerts(progressList);

  // Render Tab Reminders Checklist
  renderRemindersTab(progressList);

  // Render Garage List
  renderGarageTab();
}

// Ring Meter animator
function updateStatusRing(score, alertsCount) {
  if (!dom.progressCircle) return;

  // Dashoffset calculation (471 total)
  const offset = 471 - (471 * score) / 100;
  dom.progressCircle.style.strokeDashoffset = offset;
  dom.percentText.textContent = score + '%';

  // Set health color depending on score
  if (score >= 80) {
    dom.progressCircle.style.stroke = 'var(--color-success)';
    dom.summaryText.textContent = 'Motor Anda Sangat Sehat';
    dom.summaryText.className = 'status-summary-text text-safe';
  } else if (score >= 50) {
    dom.progressCircle.style.stroke = 'var(--color-warning)';
    dom.summaryText.textContent = `${alertsCount} Komponen Perlu Diservis`;
    dom.summaryText.className = 'status-summary-text text-warning';
  } else {
    dom.progressCircle.style.stroke = 'var(--color-danger)';
    dom.summaryText.textContent = 'Bahaya! Cek Komponen Sekarang';
    dom.summaryText.className = 'status-summary-text text-danger';
  }
}

// Alerts List on dashboard
function renderDashboardAlerts(progressList) {
  if (!dom.upcomingAlertsList) return;
  dom.upcomingAlertsList.innerHTML = '';

  const urgentItems = progressList
    .filter(item => item.status !== 'ok')
    .sort((a, b) => b.percent - a.percent);

  if (urgentItems.length === 0) {
    dom.upcomingAlertsList.innerHTML = `
      <div class="empty-state" style="padding: 20px 0;">
        <i class="lucide-check-circle" style="font-size: 32px; color: var(--color-success); opacity: 0.8; margin-bottom: 8px;"></i>
        <p style="font-size:12px;">Semua komponen aman & terlumasi baik!</p>
      </div>
    `;
    return;
  }

  urgentItems.forEach(item => {
    const alertDiv = document.createElement('div');
    alertDiv.className = 'alert-item';
    
    const iconClass = item.status === 'danger' ? 'danger' : 'warning';
    const alertTitle = item.status === 'danger' ? `Servis Darurat: ${item.name}` : `Servis Segera: ${item.name}`;
    const descText = item.status === 'danger' 
      ? `Terlewat ${item.actualKmPassed - item.interval} KM (Wajib Ganti)` 
      : `${item.kmRemaining} KM tersisa sebelum service`;

    alertDiv.innerHTML = `
      <div class="alert-icon-wrap ${iconClass}">
        <i class="lucide-alert-triangle"></i>
      </div>
      <div class="alert-details">
        <h4>${alertTitle}</h4>
        <p>${descText}</p>
      </div>
      <button class="alert-action-btn" title="Catat Servis" onclick="openDirectService('${item.key}')">
        <i class="lucide-plus"></i>
      </button>
    `;

    dom.upcomingAlertsList.appendChild(alertDiv);
  });
}

// Reminders Tab list rendering
function renderRemindersTab(progressList) {
  if (!dom.remindersList) return;
  dom.remindersList.innerHTML = '';

  progressList.forEach(item => {
    const card = document.createElement('div');
    card.className = 'card-glass reminder-progress-card';

    const lastServiceText = item.lastServiceMileage > 0 
      ? `Terakhir ganti pada ${item.lastServiceMileage.toLocaleString('id-ID')} KM`
      : 'Belum pernah diservis (sejak log awal)';

    const subInfoText = item.status === 'danger'
      ? `Terlewat ${item.actualKmPassed - item.interval} KM`
      : `${item.kmRemaining.toLocaleString('id-ID')} KM lagi`;

    card.innerHTML = `
      <div class="progress-header">
        <div>
          <span class="progress-name">${item.name}</span>
          <p style="font-size:10px; color:var(--text-muted); margin-top:2px;">${item.desc}</p>
        </div>
        <span class="progress-remaining ${item.status}">${subInfoText}</span>
      </div>
      <div class="progress-rail">
        <div class="progress-bar-fill ${item.status}" style="width: ${item.percent}%"></div>
      </div>
      <div class="progress-footer">
        <span>${lastServiceText}</span>
        <span>${item.percent}% batas</span>
      </div>
    `;

    dom.remindersList.appendChild(card);
  });
}

// Quick action log service from alert item
window.openDirectService = function(partKey) {
  populateServiceSelectOptions();
  dom.inputServicePart.value = partKey;
  openModal(dom.modalService);
};

// Garage view list
function renderGarageTab() {
  if (!dom.garageBikesList) return;
  dom.garageBikesList.innerHTML = '';

  if (state.bikes.length === 0) {
    dom.garageBikesList.innerHTML = `
      <div class="empty-state">
        <i class="lucide-bike"></i>
        <p>Belum ada motor di garasi Anda.</p>
        <button class="btn-primary" style="margin-top: 16px;" onclick="openModal(dom.modalBike)">Tambah Motor Baru</button>
      </div>
    `;
    return;
  }

  state.bikes.forEach(bike => {
    const card = document.createElement('div');
    const isActive = bike.id === state.activeBikeId;
    card.className = `card-glass garage-bike-card ${isActive ? 'active' : ''}`;
    
    // Choose icon depending on transmission
    const icon = bike.transmission === 'matic' ? 'lucide-zap' : 'lucide-cog';

    card.innerHTML = `
      <div class="bike-avatar">
        <i class="${icon}"></i>
      </div>
      <div class="bike-info">
        <h4>${bike.brand} ${bike.model}</h4>
        <p>${bike.year} | Transmisi: ${bike.transmission.toUpperCase()}</p>
        <p style="font-weight: bold; color: var(--accent-cyan);">${bike.mileage.toLocaleString('id-ID')} KM</p>
      </div>
      <div class="bike-select-dot"></div>
    `;

    // Click handler to change active motorcycle
    card.addEventListener('click', () => {
      state.activeBikeId = bike.id;
      saveState();
      updateAppView();
    });

    dom.garageBikesList.appendChild(card);
  });
}

// Trigger add motorcycle button in Garage
document.getElementById('btn-add-bike-modal')?.addEventListener('click', () => {
  openModal(dom.modalBike);
});

// HISTORY LOGS (MODAL LISTINGS)
function showHistoryLogs(type) {
  if (!state.activeBikeId) return alert('Silakan pilih motor terlebih dahulu.');
  
  dom.historyLogsContainer.innerHTML = '';
  const bike = getActiveBike();

  if (type === 'service') {
    dom.historyTitle.textContent = `Riwayat Servis - ${bike.brand} ${bike.model}`;
    const logs = state.serviceHistory
      .filter(h => h.bikeId === bike.id)
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    if (logs.length === 0) {
      dom.historyLogsContainer.innerHTML = `
        <div class="empty-state">
          <i class="lucide-clipboard-list"></i>
          <p>Belum ada catatan riwayat servis untuk motor ini.</p>
        </div>
      `;
    } else {
      logs.forEach(log => {
        const item = document.createElement('div');
        item.className = 'log-item';
        const partName = SERVICE_INTERVALS[log.partKey] ? SERVICE_INTERVALS[log.partKey].name : log.partKey;
        const formattedDate = new Date(log.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
        
        item.innerHTML = `
          <div class="log-meta">
            <h5>${partName}</h5>
            <span>${formattedDate} • ${log.mileage.toLocaleString('id-ID')} KM</span>
          </div>
          <div class="log-value">Rp ${log.cost.toLocaleString('id-ID')}</div>
        `;
        dom.historyLogsContainer.appendChild(item);
      });
    }
  } else if (type === 'diagnosis') {
    dom.historyTitle.textContent = `Riwayat Diagnosis - ${bike.brand} ${bike.model}`;
    const logs = state.diagnosisHistory
      .filter(h => h.bikeId === bike.id)
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    if (logs.length === 0) {
      dom.historyLogsContainer.innerHTML = `
        <div class="empty-state">
          <i class="lucide-heart-pulse"></i>
          <p>Belum ada catatan riwayat diagnosis untuk motor ini.</p>
        </div>
      `;
    } else {
      logs.forEach(log => {
        const item = document.createElement('div');
        item.className = 'log-item diagnosis';
        
        let sevText = '';
        if (log.severity === 'hijau') sevText = 'Ringan';
        else if (log.severity === 'kuning') sevText = 'Sedang';
        else if (log.severity === 'merah') sevText = 'Bahaya';

        item.innerHTML = `
          <div class="log-meta">
            <h5>${log.title}</h5>
            <span>${log.date}</span>
          </div>
          <div class="log-value text-${log.severity}">${sevText}</div>
        `;
        dom.historyLogsContainer.appendChild(item);
      });
    }
  }

  openModal(dom.modalHistory);
}

// AI DIAGNOSTICS CHATBOT FLOW
function initDiagnosticsChat() {
  diagnosticsSession = new MotoCareDiagnostics();
  
  // Clear chat
  dom.chatMessages.innerHTML = '';
  dom.chatOptions.innerHTML = '';

  // Get initial welcome message
  const welcomePrompt = diagnosticsSession.getNextPrompt();
  displayBotMessage(welcomePrompt.text, welcomePrompt.options);
}

function displayBotMessage(text, options = []) {
  showTypingIndicator();

  // Mock typing delay
  setTimeout(() => {
    removeTypingIndicator();

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble bot';
    bubble.innerHTML = text;
    dom.chatMessages.appendChild(bubble);
    scrollToBottom();

    // Render options
    renderChatOptions(options);
  }, 750);
}

function displayUserMessage(text) {
  const bubble = document.createElement('div');
  bubble.className = 'message-bubble user';
  bubble.textContent = text;
  dom.chatMessages.appendChild(bubble);
  scrollToBottom();
}

function showTypingIndicator() {
  removeTypingIndicator(); // Ensure clean start
  const indicator = document.createElement('div');
  indicator.id = 'chat-typing-indicator';
  indicator.className = 'message-bubble bot';
  indicator.innerHTML = `
    <div class="typing-indicator">
      <span></span>
      <span></span>
      <span></span>
    </div>
  `;
  dom.chatMessages.appendChild(indicator);
  scrollToBottom();
}

function removeTypingIndicator() {
  const indicator = document.getElementById('chat-typing-indicator');
  if (indicator) indicator.remove();
}

function scrollToBottom() {
  dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
}

function renderChatOptions(options) {
  dom.chatOptions.innerHTML = '';
  if (!options || options.length === 0) return;

  options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'chat-option-btn';
    btn.textContent = opt.text;
    btn.addEventListener('click', () => handleOptionClick(opt));
    dom.chatOptions.appendChild(btn);
  });
}

function handleOptionClick(option) {
  // 1. Render user message in chat
  displayUserMessage(option.text);
  dom.chatOptions.innerHTML = ''; // hide choices immediately

  // 2. Process choice in diagnostics session
  const nextPrompt = diagnosticsSession.getNextPrompt(option.value);

  // If special actions (Save Report or Restart)
  if (option.value === 'save_report') {
    saveDiagnosisReport();
    return;
  }
  if (option.value === 'restart') {
    initDiagnosticsChat();
    return;
  }

  // 3. Render next AI response
  displayBotMessage(nextPrompt.text, nextPrompt.options);
}

function saveDiagnosisReport() {
  const activeBike = getActiveBike();
  if (!activeBike) return alert('Silakan tambahkan motor terlebih dahulu.');

  const lastReportKey = diagnosticsSession.answers.resultKey;
  const data = DIAGNOSTIC_DATABASE[lastReportKey];

  if (!data) return;

  const newReport = {
    id: 'diag_' + Date.now(),
    bikeId: activeBike.id,
    title: data.title,
    severity: data.severity,
    date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  };

  state.diagnosisHistory.push(newReport);
  saveState();

  // Inform user
  showTypingIndicator();
  setTimeout(() => {
    removeTypingIndicator();
    const bubble = document.createElement('div');
    bubble.className = 'message-bubble bot';
    bubble.innerHTML = `✅ **Laporan berhasil disimpan ke riwayat diagnosis motor Anda!**<br><br>Apakah Anda ingin mendiagnosis keluhan lain?`;
    dom.chatMessages.appendChild(bubble);
    scrollToBottom();

    renderChatOptions([
      { text: 'Mulai Diagnosis Baru', value: 'restart' }
    ]);
  }, 600);
}
