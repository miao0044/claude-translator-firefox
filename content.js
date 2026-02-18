// Claude Translator — Content Script
// Renders the translation popup on the active page.
// Handles: popup creation, drag/resize, message passing with background script.

// --- Helper ---

function createElement(tag, className, textContent) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (textContent) el.textContent = textContent;
  return el;
}

// --- Popup Builder ---
// Creates a floating, draggable, resizable popup anchored to the top of the viewport.

function createPopup() {
  // Remove existing popup if present
  const existing = document.getElementById('claude-translator-popup');
  if (existing) existing.remove();
  
  const popup = document.createElement('div');
  popup.id = 'claude-translator-popup';
  
  // Header (doubles as drag handle)
  const header = createElement('div', 'claude-translator-header');
  const title = createElement('span', 'claude-translator-title');
  const closeBtn = createElement('button', 'claude-translator-close', '×');
  closeBtn.title = 'Close';
  header.appendChild(title);
  header.appendChild(closeBtn);
  
  // Content area (loading spinner, result text, error message)
  const content = createElement('div', 'claude-translator-content');
  
  const loading = createElement('div', 'claude-translator-loading');
  const spinner = createElement('div', 'claude-translator-spinner');
  const loadingText = createElement('span', null, 'Translating...');
  loading.appendChild(spinner);
  loading.appendChild(loadingText);
  
  const result = createElement('div', 'claude-translator-result');
  result.style.display = 'none';
  
  const error = createElement('div', 'claude-translator-error');
  error.style.display = 'none';
  
  content.appendChild(loading);
  content.appendChild(result);
  content.appendChild(error);
  
  // Action bar
  const actions = createElement('div', 'claude-translator-actions');
  const copyBtn = createElement('button', 'claude-translator-copy', '📋 Copy');
  copyBtn.title = 'Copy to clipboard';
  actions.appendChild(copyBtn);
  
  // Assemble popup
  popup.appendChild(header);
  popup.appendChild(content);
  popup.appendChild(actions);
  document.body.appendChild(popup);
  
  // --- Event Handlers ---
  
  closeBtn.addEventListener('click', () => popup.remove());
  
  // Copy result to clipboard
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(result.textContent).then(() => {
      copyBtn.textContent = '✓ Copied';
      setTimeout(() => { copyBtn.textContent = '📋 Copy'; }, 2000);
    });
  });
  
  // Close on Escape key
  document.addEventListener('keydown', function closeOnEsc(e) {
    if (e.key === 'Escape') {
      popup.remove();
      document.removeEventListener('keydown', closeOnEsc);
    }
  });
  
  // --- Drag Implementation ---
  let isDragging = false;
  let isResizing = false;
  let startX, startY, startLeft, startTop;
  
  header.addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('claude-translator-close')) return;
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const rect = popup.getBoundingClientRect();
    startLeft = rect.left;
    startTop = rect.top;
    // Switch from right-anchored to left-anchored positioning
    popup.style.right = 'auto';
    popup.style.left = startLeft + 'px';
    popup.style.width = rect.width + 'px';
    e.preventDefault();
  });
  
  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    let newLeft = startLeft + (e.clientX - startX);
    let newTop = startTop + (e.clientY - startY);
    // Constrain to viewport bounds
    newLeft = Math.max(0, Math.min(newLeft, window.innerWidth - popup.offsetWidth));
    newTop = Math.max(0, Math.min(newTop, window.innerHeight - popup.offsetHeight));
    popup.style.left = newLeft + 'px';
    popup.style.top = newTop + 'px';
  });
  
  document.addEventListener('mouseup', () => { isDragging = false; });
  
  // --- Resize Implementation ---
  let resizeStartX, resizeStartY, resizeStartWidth, resizeStartHeight;
  
  popup.addEventListener('mousedown', (e) => {
    const rect = popup.getBoundingClientRect();
    const isInResizeZone = (e.clientX > rect.right - 16) && (e.clientY > rect.bottom - 16);
    if (isInResizeZone) {
      isResizing = true;
      resizeStartX = e.clientX;
      resizeStartY = e.clientY;
      resizeStartWidth = rect.width;
      resizeStartHeight = rect.height;
      popup.style.right = 'auto';
      popup.style.width = rect.width + 'px';
      e.preventDefault();
      e.stopPropagation();
    }
  });
  
  document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    popup.style.width = Math.max(300, resizeStartWidth + (e.clientX - resizeStartX)) + 'px';
    popup.style.height = Math.max(150, resizeStartHeight + (e.clientY - resizeStartY)) + 'px';
  });
  
  document.addEventListener('mouseup', () => { isResizing = false; });
  
  return popup;
}

// --- Display Functions ---

function showLoading(type) {
  createPopup();
}

function showResult(result) {
  const popup = document.getElementById('claude-translator-popup');
  if (!popup) return;
  popup.querySelector('.claude-translator-loading').style.display = 'none';
  const resultEl = popup.querySelector('.claude-translator-result');
  resultEl.style.display = 'block';
  resultEl.textContent = result;
}

function showError(error) {
  const popup = document.getElementById('claude-translator-popup');
  if (!popup) return;
  popup.querySelector('.claude-translator-loading').style.display = 'none';
  const errorEl = popup.querySelector('.claude-translator-error');
  errorEl.style.display = 'block';
  errorEl.textContent = '';
  
  const strong = document.createElement('strong');
  strong.textContent = 'Error';
  errorEl.appendChild(strong);
  errorEl.appendChild(document.createElement('br'));
  errorEl.appendChild(document.createTextNode(error));
  errorEl.appendChild(document.createElement('br'));
  errorEl.appendChild(document.createElement('br'));
  const small = document.createElement('small');
  small.textContent = 'Make sure the LiteLLM proxy server is running';
  errorEl.appendChild(small);
}

// --- Message Listener ---
// Receives commands from the background script.

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'showLoading':
      showLoading(message.type);
      break;
    case 'showResult':
      showResult(message.result);
      break;
    case 'showError':
      showError(message.error);
      break;
    case 'getSelectedText':
      sendResponse({ selectedText: window.getSelection().toString().trim() });
      return true; // async response
  }
});
