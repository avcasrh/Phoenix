const STORAGE_KEY = 'virtual_wallet_state_v1';

const defaultState = {
  currency: 'USD', // 'USD' ou 'SAT'
  lang: 'PT', // 'PT' ou 'EN'
  btcPriceUsd: 100000, // 1 BTC = 100.000 USD (1 USD = 1.000 sat)
  showNotifBanner: true,
  showBackupBanner: false,
  showBottomBar: true,
  transactions: []
};

let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...defaultState };
    return { ...defaultState, ...JSON.parse(raw) };
  } catch {
    return { ...defaultState };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Conversões
function usdToSat(usd) {
  return Math.round((usd / state.btcPriceUsd) * 100000000);
}

function satToUsd(sat) {
  return (sat / 100000000) * state.btcPriceUsd;
}

function getTotalSat() {
  return state.transactions.reduce((acc, tx) => acc + tx.amountSat, 0);
}

// Formatação
function formatSatNumber(sat) {
  const abs = Math.abs(Math.round(sat));
  return abs.toLocaleString('en-US'); // Ex: 107,100 igual à foto 3
}

function formatUsdNumber(usd) {
  const abs = Math.abs(usd);
  return abs.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatAmountForCurrency(satAmount) {
  const sign = satAmount < 0 ? '-' : '';
  const absSat = Math.abs(satAmount);
  if (state.currency === 'USD') {
    const usd = satToUsd(absSat);
    return `${sign}${formatUsdNumber(usd)} USD`;
  }
  return `${sign}${formatSatNumber(absSat)} sat`;
}

// Renderização Principal
function renderApp() {
  const totalSat = getTotalSat();

  // Saldo principal
  const balanceNumberEl = document.getElementById('balanceNumber');
  const balanceCurrencyEl = document.getElementById('balanceCurrency');

  if (state.currency === 'USD') {
    balanceNumberEl.textContent = formatUsdNumber(satToUsd(totalSat));
    balanceCurrencyEl.textContent = 'USD';
  } else {
    balanceNumberEl.textContent = formatSatNumber(totalSat);
    balanceCurrencyEl.textContent = 'sat';
  }

  // Textos de idioma
  const faqText = document.getElementById('faqText');
  const receiveLabel = document.getElementById('receiveLabel');
  const sendLabel = document.getElementById('sendLabel');

  if (state.lang === 'PT') {
    faqText.textContent = 'Perguntas frequ...';
    receiveLabel.textContent = 'Receber';
    sendLabel.textContent = 'Enviar';
  } else {
    faqText.textContent = 'FAQ';
    receiveLabel.textContent = 'Receive';
    sendLabel.textContent = 'Send';
  }

  // Banner
  const bannerContainer = document.getElementById('bannerContainer');
  bannerContainer.innerHTML = '';

  if (state.transactions.length === 0 && state.showNotifBanner) {
    bannerContainer.innerHTML = `
      <div class="banner-card">
        <div class="banner-left">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
          </svg>
          <span>Ativar notificações do Android</span>
        </div>
        <div class="banner-right">
          <div class="banner-divider"></div>
          <span class="plus-one-badge">+1</span>
        </div>
      </div>
    `;
  } else if (state.showBackupBanner) {
    bannerContainer.innerHTML = `
      <div class="banner-card">
        <div class="banner-left">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"></path>
          </svg>
          <span>Backup your wallet to prevent losing your bitcoins.</span>
        </div>
      </div>
    `;
  }

  // Área de Conteúdo (Vazio ou Lista)
  const contentArea = document.getElementById('contentArea');
  contentArea.innerHTML = '';

  if (state.transactions.length === 0) {
    contentArea.innerHTML = `
      <p class="empty-text">
        Use os botões Receber e Enviar na parte inferior desta tela para começar.
      </p>
    `;
  } else {
    const listEl = document.createElement('div');
    listEl.className = 'tx-list';

    state.transactions.forEach(tx => {
      const isIn = tx.amountSat >= 0;
      const absSat = Math.abs(tx.amountSat);
      const displayVal = formatAmountForCurrency(absSat);
      const sign = isIn ? '+' : '-';

      const item = document.createElement('div');
      item.className = 'tx-item';
      item.innerHTML = `
        <div class="tx-left">
          <div class="tx-status-icon">
            ${
              tx.icon === 'link'
                ? `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5">
                     <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                     <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                   </svg>`
                : `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                     <polyline points="20 6 9 17 4 12"></polyline>
                   </svg>`
            }
          </div>
          <div class="tx-info">
            <span class="tx-title">${escapeHtml(tx.title)}</span>
            <span class="tx-time">${escapeHtml(tx.time)}</span>
          </div>
        </div>
        <div class="tx-amount ${isIn ? 'in' : 'out'}">
          ${sign}${displayVal}
        </div>
      `;
      listEl.appendChild(item);
    });

    contentArea.appendChild(listEl);
  }

  // Barra verde inferior
  document.getElementById('bottomGreenBar').style.display = state.showBottomBar ? 'block' : 'none';

  renderSecretMenuFields();
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// Preencher controles do Menu Secreto
function renderSecretMenuFields() {
  document.getElementById('setCurrencyUSD').classList.toggle('active', state.currency === 'USD');
  document.getElementById('setCurrencySAT').classList.toggle('active', state.currency === 'SAT');

  document.getElementById('setLangPT').classList.toggle('active', state.lang === 'PT');
  document.getElementById('setLangEN').classList.toggle('active', state.lang === 'EN');

  const btcPriceInput = document.getElementById('btcPriceInput');
  if (document.activeElement !== btcPriceInput) {
    btcPriceInput.value = state.btcPriceUsd;
  }

  const satPerUsd = Math.round(100000000 / state.btcPriceUsd);
  document.getElementById('ratePreview').textContent =
    `1 USD ≈ ${satPerUsd.toLocaleString('en-US')} sat | 1 BTC = $${Number(state.btcPriceUsd).toLocaleString('en-US')}`;

  document.getElementById('toggleNotifBanner').checked = state.showNotifBanner;
  document.getElementById('toggleBackupBanner').checked = state.showBackupBanner;
  document.getElementById('toggleBottomBar').checked = state.showBottomBar;

  renderTxManagerList();
  updateTxFormPreview();
}

function renderTxManagerList() {
  const container = document.getElementById('txManagerList');
  container.innerHTML = '';

  if (state.transactions.length === 0) {
    container.innerHTML = `<p class="hint">Nenhuma transação cadastrada.</p>`;
    return;
  }

  state.transactions.forEach(tx => {
    const isIn = tx.amountSat >= 0;
    const absSat = Math.abs(tx.amountSat);
    const usdVal = satToUsd(absSat);

    const row = document.createElement('div');
    row.className = 'manager-item';
    row.innerHTML = `
      <div class="manager-item-info">
        <span class="manager-item-title">${escapeHtml(tx.title)}</span>
        <span class="manager-item-sub">
          ${isIn ? '+' : '-'}${formatSatNumber(absSat)} sat (~ $${formatUsdNumber(usdVal)}) • ${escapeHtml(tx.time)}
        </span>
      </div>
      <div class="manager-item-actions">
        <button type="button" class="mini-btn" data-edit="${tx.id}">Editar</button>
        <button type="button" class="mini-btn danger" data-delete="${tx.id}">Excluir</button>
      </div>
    `;
    container.appendChild(row);
  });

  container.querySelectorAll('[data-edit]').forEach(btn => {
    btn.addEventListener('click', () => openTxFormForEdit(btn.dataset.edit));
  });

  container.querySelectorAll('[data-delete]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.transactions = state.transactions.filter(t => t.id !== btn.dataset.delete);
      saveState();
      renderApp();
    });
  });
}

// Form de Transação
const txForm = document.getElementById('txForm');

function openTxFormForNew() {
  document.getElementById('txEditId').value = '';
  document.getElementById('txTitle').value = '';
  document.getElementById('txTime').value = state.lang === 'PT' ? 'agora mesmo' : 'just now';
  document.getElementById('txType').value = 'in';
  document.getElementById('txCurrency').value = state.currency;
  document.getElementById('txValue').value = '';
  document.getElementById('txIcon').value = 'check';
  txForm.style.display = 'flex';
  updateTxFormPreview();
}

function openTxFormForEdit(id) {
  const tx = state.transactions.find(t => t.id === id);
  if (!tx) return;

  document.getElementById('txEditId').value = tx.id;
  document.getElementById('txTitle').value = tx.title;
  document.getElementById('txTime').value = tx.time;
  document.getElementById('txType').value = tx.amountSat >= 0 ? 'in' : 'out';
  document.getElementById('txCurrency').value = state.currency;

  const absSat = Math.abs(tx.amountSat);
  if (state.currency === 'USD') {
    document.getElementById('txValue').value = satToUsd(absSat).toFixed(2);
  } else {
    document.getElementById('txValue').value = absSat;
  }

  document.getElementById('txIcon').value = tx.icon || 'check';
  txForm.style.display = 'flex';
  updateTxFormPreview();
}

function updateTxFormPreview() {
  const val = parseFloat(document.getElementById('txValue').value);
  const cur = document.getElementById('txCurrency').value;
  const preview = document.getElementById('txConversionPreview');

  if (isNaN(val) || val < 0) {
    preview.textContent = 'Digite um valor para ver a conversão automática.';
    return;
  }

  if (cur === 'USD') {
    const sat = usdToSat(val);
    preview.textContent = `Convertido: $${formatUsdNumber(val)} USD = ${formatSatNumber(sat)} sat`;
  } else {
    const usd = satToUsd(val);
    preview.textContent = `Convertido: ${formatSatNumber(val)} sat = $${formatUsdNumber(usd)} USD`;
  }
}

document.getElementById('txValue').addEventListener('input', updateTxFormPreview);
document.getElementById('txCurrency').addEventListener('change', updateTxFormPreview);

document.getElementById('addTxBtn').addEventListener('click', openTxFormForNew);

document.getElementById('cancelTxBtn').addEventListener('click', () => {
  txForm.style.display = 'none';
});

document.getElementById('saveTxBtn').addEventListener('click', () => {
  const id = document.getElementById('txEditId').value;
  const title = document.getElementById('txTitle').value.trim() || 'Transferência';
  const time = document.getElementById('txTime').value.trim() || 'agora mesmo';
  const type = document.getElementById('txType').value;
  const currency = document.getElementById('txCurrency').value;
  const rawVal = parseFloat(document.getElementById('txValue').value);
  const icon = document.getElementById('txIcon').value;

  if (isNaN(rawVal) || rawVal < 0) {
    alert('Por favor, informe um valor numérico válido.');
    return;
  }

  let sat = currency === 'USD' ? usdToSat(rawVal) : Math.round(rawVal);
  if (type === 'out') sat = -sat;

  if (id) {
    const idx = state.transactions.findIndex(t => t.id === id);
    if (idx !== -1) {
      state.transactions[idx] = {
        ...state.transactions[idx],
        title,
        time,
        amountSat: sat,
        icon
      };
    }
  } else {
    state.transactions.unshift({
      id: Date.now().toString(),
      title,
      time,
      amountSat: sat,
      icon
    });
  }

  txForm.style.display = 'none';
  saveState();
  renderApp();
});

// Eventos do Menu Secreto
document.getElementById('secretTrigger').addEventListener('click', () => {
  renderSecretMenuFields();
  document.getElementById('secretModal').classList.add('open');
});

document.getElementById('closeSecretModal').addEventListener('click', () => {
  document.getElementById('secretModal').classList.remove('open');
});

document.getElementById('setCurrencyUSD').addEventListener('click', () => {
  state.currency = 'USD';
  saveState();
  renderApp();
});

document.getElementById('setCurrencySAT').addEventListener('click', () => {
  state.currency = 'SAT';
  saveState();
  renderApp();
});

document.getElementById('setLangPT').addEventListener('click', () => {
  state.lang = 'PT';
  saveState();
  renderApp();
});

document.getElementById('setLangEN').addEventListener('click', () => {
  state.lang = 'EN';
  saveState();
  renderApp();
});

document.getElementById('btcPriceInput').addEventListener('input', (e) => {
  const val = parseFloat(e.target.value);
  if (!isNaN(val) && val > 0) {
    state.btcPriceUsd = val;
    saveState();
    renderApp();
  }
});

document.getElementById('toggleNotifBanner').addEventListener('change', (e) => {
  state.showNotifBanner = e.target.checked;
  saveState();
  renderApp();
});

document.getElementById('toggleBackupBanner').addEventListener('change', (e) => {
  state.showBackupBanner = e.target.checked;
  saveState();
  renderApp();
});

document.getElementById('toggleBottomBar').addEventListener('change', (e) => {
  state.showBottomBar = e.target.checked;
  saveState();
  renderApp();
});

// Ajuste Rápido de Saldo Total
document.getElementById('applyQuickBalanceBtn').addEventListener('click', () => {
  const val = parseFloat(document.getElementById('quickBalanceInput').value);
  const cur = document.getElementById('quickBalanceCurrency').value;
  if (isNaN(val)) {
    alert('Digite um valor numérico para o saldo total.');
    return;
  }

  const targetSat = cur === 'USD' ? usdToSat(val) : Math.round(val);
  const currentSat = getTotalSat();
  const diffSat = targetSat - currentSat;

  if (diffSat !== 0) {
    state.transactions.unshift({
      id: 'ajuste_' + Date.now(),
      title: 'Ajuste de Saldo',
      time: 'agora mesmo',
      amountSat: diffSat,
      icon: 'check'
    });
  }

  saveState();
  renderApp();
  document.getElementById('quickBalanceInput').value = '';
});

// Presets
document.getElementById('presetEmptyBtn').addEventListener('click', () => {
  state.transactions = [];
  state.showNotifBanner = true;
  state.showBackupBanner = false;
  state.currency = 'USD';
  saveState();
  renderApp();
  document.getElementById('secretModal').classList.remove('open');
});

document.getElementById('presetDemoBtn').addEventListener('click', () => {
  state.btcPriceUsd = 100000;
  state.showNotifBanner = false;
  state.showBackupBanner = true;
  state.currency = 'SAT';
  state.lang = 'EN';
  state.transactions = [
    { id: '1', title: 'Refund from PM', time: 'just now', amountSat: 3400, icon: 'check' },
    { id: '2', title: '🥞 and 🍿', time: '1 minute ago', amountSat: -13219, icon: 'check' },
    { id: '3', title: 'Tip 🌟', time: '4 minutes ago', amountSat: -1008, icon: 'check' },
    { id: '4', title: 'On-chain payment', time: '35 minutes ago', amountSat: -52123, icon: 'link' },
    { id: '5', title: 'Point Break Café', time: '49 minutes ago', amountSat: -27578, icon: 'check' },
    { id: '6', title: 'My first bitcoins 🪙', time: '3 hours ago', amountSat: 197630, icon: 'check' }
  ];
  saveState();
  renderApp();
  document.getElementById('secretModal').classList.remove('open');
});

// Modais FAQ e Receber/Enviar
document.getElementById('openFaqBtn').addEventListener('click', () => {
  document.getElementById('faqModal').classList.add('open');
});

document.getElementById('closeFaqModal').addEventListener('click', () => {
  document.getElementById('faqModal').classList.remove('open');
});

function openActionModal(type) {
  const modal = document.getElementById('actionModal');
  const title = document.getElementById('actionModalTitle');
  const body = document.getElementById('actionModalBody');

  if (type === 'receive') {
    title.textContent = state.lang === 'PT' ? 'Receber' : 'Receive';
    body.innerHTML = `
      <p class="hint">Toque em "+ Nova" no menu secreto para adicionar uma entrada ou use o endereço fictício abaixo:</p>
      <div class="manager-item" style="word-break:break-all;">bc1q9x7f4k2m8v3p6w1z0r5t8y2u4i6o8a0s2d4f6g</div>
    `;
  } else {
    title.textContent = state.lang === 'PT' ? 'Enviar' : 'Send';
    body.innerHTML = `
      <p class="hint">Para registrar uma saída personalizada, abra o menu secreto tocando no saldo principal e clique em "+ Nova".</p>
    `;
  }
  modal.classList.add('open');
}

document.getElementById('receiveBtn').addEventListener('click', () => openActionModal('receive'));
document.getElementById('sendBtn').addEventListener('click', () => openActionModal('send'));
document.getElementById('settingsBtn').addEventListener('click', () => {
  renderSecretMenuFields();
  document.getElementById('secretModal').classList.add('open');
});

document.getElementById('closeActionModal').addEventListener('click', () => {
  document.getElementById('actionModal').classList.remove('open');
});

// Service Worker para PWA / Vortex
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Inicializa
renderApp();