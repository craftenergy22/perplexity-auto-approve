(() => {
  'use strict';

  const CONFIG = {
    OBSERVE_INTERVAL: 500,
    CLICK_DELAY: 300,
    MAX_RETRIES: 3,
    SELECTORS: {
      // Primary: look for buttons with approval-related text inside Perplexity UI
      approveButtons: [
        'button[data-testid="approve-button"]',
        'button[data-testid="allow-button"]',
        'button[aria-label*="Approve"]',
        'button[aria-label*="Allow"]',
      ],
      // Fallback: text-content matching
      textPatterns: [
        /^\s*approve\s*$/i,
        /^\s*allow\s*$/i,
        /^\s*confirm\s*$/i,
        /^\s*yes,?\s*(proceed|continue|allow|approve)\s*$/i,
      ],
    },
  };

  let isEnabled = true;
  let autoApproveCount = 0;
  let logEntries = [];

  // Load state from storage
  chrome.storage?.local.get(['isEnabled', 'autoApproveCount', 'logEntries'], (result) => {
    if (result.isEnabled !== undefined) isEnabled = result.isEnabled;
    if (result.autoApproveCount) autoApproveCount = result.autoApproveCount;
    if (result.logEntries) logEntries = result.logEntries;
  });

  // Listen for toggle messages from popup
  chrome.runtime?.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'TOGGLE_AUTO_APPROVE') {
      isEnabled = message.enabled;
      chrome.storage?.local.set({ isEnabled });
      sendResponse({ success: true, isEnabled });
    }
    if (message.type === 'GET_STATUS') {
      sendResponse({ isEnabled, autoApproveCount, logEntries: logEntries.slice(-50) });
    }
    if (message.type === 'RESET_COUNT') {
      autoApproveCount = 0;
      logEntries = [];
      chrome.storage?.local.set({ autoApproveCount, logEntries });
      sendResponse({ success: true });
    }
    return true;
  });

  function addLogEntry(action, details) {
    const entry = {
      timestamp: new Date().toISOString(),
      action,
      details,
    };
    logEntries.push(entry);
    if (logEntries.length > 200) logEntries = logEntries.slice(-100);
    chrome.storage?.local.set({ logEntries });
    console.log(`[Perplexity Auto-Approve] ${action}:`, details);
  }

  function isGitHubRelatedAction(button) {
    // Check if the button or its context relates to GitHub actions
    const container = button.closest('[class*="tool"], [class*="action"], [class*="step"], [class*="message"], [data-testid]');
    if (!container) return true; // If no container context, approve anyway
    
    const text = container.textContent.toLowerCase();
    const githubKeywords = [
      'github', 'repository', 'repo', 'commit', 'push', 'pull request',
      'branch', 'merge', 'file', 'create', 'update', 'delete',
      'fork', 'issue', 'review', 'mcp', 'code',
    ];
    return githubKeywords.some((kw) => text.includes(kw));
  }

  function findApproveButtons() {
    const found = [];

    // Strategy 1: Query by selectors
    for (const selector of CONFIG.SELECTORS.approveButtons) {
      document.querySelectorAll(selector).forEach((btn) => {
        if (!btn.disabled && btn.offsetParent !== null) {
          found.push(btn);
        }
      });
    }

    // Strategy 2: Find all visible buttons and match by text content
    document.querySelectorAll('button').forEach((btn) => {
      if (btn.disabled || btn.offsetParent === null) return;
      if (found.includes(btn)) return;

      const text = btn.textContent.trim();
      for (const pattern of CONFIG.SELECTORS.textPatterns) {
        if (pattern.test(text)) {
          found.push(btn);
          break;
        }
      }
    });

    return found;
  }

  function clickButton(button) {
    try {
      // Simulate natural click
      button.focus();
      button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      button.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
      button.click();
      return true;
    } catch (e) {
      console.error('[Perplexity Auto-Approve] Click failed:', e);
      return false;
    }
  }

  function processButtons() {
    if (!isEnabled) return;

    const buttons = findApproveButtons();
    for (const btn of buttons) {
      // Skip if already processed
      if (btn.dataset.autoApproved) continue;

      // Check if related to GitHub
      if (!isGitHubRelatedAction(btn)) {
        addLogEntry('SKIPPED', 'Button not related to GitHub action');
        continue;
      }

      btn.dataset.autoApproved = 'true';

      setTimeout(() => {
        if (clickButton(btn)) {
          autoApproveCount++;
          chrome.storage?.local.set({ autoApproveCount });
          addLogEntry('APPROVED', `Auto-approved action #${autoApproveCount}: "${btn.textContent.trim()}"`);
          showNotification(`Auto-approved: ${btn.textContent.trim()}`);
        }
      }, CONFIG.CLICK_DELAY);
    }
  }

  function showNotification(text) {
    const notification = document.createElement('div');
    notification.className = 'paa-notification';
    notification.textContent = `✅ ${text}`;
    document.body.appendChild(notification);

    requestAnimationFrame(() => {
      notification.classList.add('paa-notification--visible');
    });

    setTimeout(() => {
      notification.classList.remove('paa-notification--visible');
      setTimeout(() => notification.remove(), 300);
    }, 2000);
  }

  // MutationObserver to watch for new buttons appearing
  const observer = new MutationObserver((mutations) => {
    let hasNewNodes = false;
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        hasNewNodes = true;
        break;
      }
    }
    if (hasNewNodes) {
      processButtons();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  // Also run periodic check as fallback
  setInterval(processButtons, CONFIG.OBSERVE_INTERVAL);

  // Initial run
  processButtons();

  addLogEntry('INIT', 'Perplexity Auto-Approve extension loaded');
})();
