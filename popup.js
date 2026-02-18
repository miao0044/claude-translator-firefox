// Claude Translator — Settings Popup
// Manages extension settings: proxy URL, model selection, target language.

const DEFAULT_SETTINGS = {
  serverUrl: 'http://localhost:8000',
  model: 'claude-3-5-sonnet-20241022',
  targetLanguage: '简体中文'
};

// Load saved settings into the form
async function loadSettings() {
  const result = await browser.storage.local.get('settings');
  const settings = result.settings || DEFAULT_SETTINGS;
  document.getElementById('serverUrl').value = settings.serverUrl;
  document.getElementById('model').value = settings.model;
  document.getElementById('targetLanguage').value = settings.targetLanguage;
}

// Save current form values to browser storage
async function saveSettings(e) {
  e.preventDefault();
  const settings = {
    serverUrl: (document.getElementById('serverUrl').value.trim() || DEFAULT_SETTINGS.serverUrl).replace(/\/+$/, ''),
    model: document.getElementById('model').value,
    targetLanguage: document.getElementById('targetLanguage').value
  };
  await browser.storage.local.set({ settings });
  showStatus('Settings saved!', 'success');
}

// Test connection to the LiteLLM proxy server
async function testConnection() {
  const serverUrl = document.getElementById('serverUrl').value.trim() || DEFAULT_SETTINGS.serverUrl;
  showStatus('Testing connection...', 'success');
  
  try {
    // Step 1: Health check
    const healthResponse = await fetch(`${serverUrl}/health`, { method: 'GET' });
    if (!healthResponse.ok) throw new Error(`Server returned ${healthResponse.status}`);
    
    // Step 2: Test API call with a minimal prompt
    const apiResponse = await fetch(`${serverUrl}/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': 'sk-local-proxy-key',
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: document.getElementById('model').value,
        max_tokens: 50,
        messages: [{ role: 'user', content: 'Reply with "Connection successful"' }]
      })
    });
    
    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();
      throw new Error(`API error: ${errorText}`);
    }
    
    const data = await apiResponse.json();
    const reply = data.content?.[0]?.text?.substring(0, 50) || '';
    showStatus(`✓ Connected! Response: ${reply}`, 'success');
  } catch (error) {
    showStatus(`✗ Connection failed: ${error.message}`, 'error');
  }
}

// Display status message in the popup
function showStatus(message, type) {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = `status ${type}`;
}

// Initialize
document.addEventListener('DOMContentLoaded', loadSettings);
document.getElementById('settings-form').addEventListener('submit', saveSettings);
document.getElementById('test-btn').addEventListener('click', testConnection);
