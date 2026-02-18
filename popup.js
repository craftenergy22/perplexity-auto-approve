document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('toggleSwitch');
  const approveCount = document.getElementById('approveCount');
  const statusText = document.getElementById('statusText');
  const logContainer = document.getElementById('logContainer');
  const resetBtn = document.getElementById('resetBtn');

  function updateUI(status) {
    toggle.checked = status.isEnabled;
    approveCount.textContent = status.autoApproveCount || 0;
    statusText.textContent = status.isEnabled ? 'ON' : 'OFF';
    statusText.style.color = status.isEnabled ? '#3fb950' : '#f85149';

    if (status.logEntries && status.logEntries.length > 0) {
      logContainer.innerHTML = status.logEntries
        .slice(-10)
        .reverse()
        .map((entry) => {
          const time = new Date(entry.timestamp).toLocaleTimeString();
          const actionClass = entry.action === 'APPROVED' ? 'action-approve' : 'action-skip';
          return `<div class="log-entry">
            <span class="time">${time}</span>
            <span class="${actionClass}">${entry.action}</span>
            ${entry.details}
          </div>`;
        })
        .join('');
    }
  }

  // Get current status from content script
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_STATUS' }, (response) => {
        if (response) updateUI(response);
      });
    }
  });

  // Also load from storage as fallback
  chrome.storage.local.get(['isEnabled', 'autoApproveCount'], (result) => {
    if (result.isEnabled !== undefined) toggle.checked = result.isEnabled;
    if (result.autoApproveCount) approveCount.textContent = result.autoApproveCount;
    statusText.textContent = toggle.checked ? 'ON' : 'OFF';
    statusText.style.color = toggle.checked ? '#3fb950' : '#f85149';
  });

  toggle.addEventListener('change', () => {
    const enabled = toggle.checked;
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'TOGGLE_AUTO_APPROVE',
          enabled,
        });
      }
    });
    chrome.storage.local.set({ isEnabled: enabled });
    statusText.textContent = enabled ? 'ON' : 'OFF';
    statusText.style.color = enabled ? '#3fb950' : '#f85149';
  });

  resetBtn.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'RESET_COUNT' });
      }
    });
    approveCount.textContent = '0';
    logContainer.innerHTML = '<div class="empty-log">No activity yet</div>';
  });
});
