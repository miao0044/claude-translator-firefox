// Claude Translator — Background Script
// Handles context menu creation, API calls, and keyboard shortcut commands.

// Default configuration
const DEFAULT_SETTINGS = {
  serverUrl: 'http://localhost:8000',
  model: 'claude-3-5-sonnet-20241022',
  targetLanguage: '简体中文'
};

// --- Context Menu Setup ---

browser.contextMenus.create({
  id: 'translate-to-chinese',
  title: '翻译成中文',
  contexts: ['selection']
});

browser.contextMenus.create({
  id: 'translate-to-english',
  title: 'Translate to English',
  contexts: ['selection']
});

browser.contextMenus.create({
  id: 'explain-text',
  title: '解释这段文字',
  contexts: ['selection']
});

// --- Settings ---

async function getSettings() {
  const result = await browser.storage.local.get('settings');
  return result.settings || DEFAULT_SETTINGS;
}

// --- Claude API Communication ---
// Sends prompts to the local LiteLLM proxy, which forwards them to Anthropic's API.
// This architecture keeps the API key server-side and out of the browser.

async function callClaudeAPI(prompt, settings) {
  const response = await fetch(`${settings.serverUrl}/v1/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': 'sk-local-proxy-key',
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: settings.model,
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API request failed: ${response.status} - ${errorText}`);
  }
  
  const data = await response.json();
  if (data.content && data.content.length > 0) {
    return data.content[0].text;
  }
  throw new Error('Failed to parse API response');
}

// --- Prompt Builder ---
// Constructs task-specific prompts based on the action type.

function buildPrompt(menuItemId, selectedText, settings) {
  switch (menuItemId) {
    case 'translate-to-chinese':
      return `请将以下文字翻译成${settings.targetLanguage}。只输出翻译结果，不要添加任何解释或说明。\n\n原文：\n${selectedText}`;
    case 'translate-to-english':
      return `Please translate the following text to English. Only output the translation, no explanations.\n\nOriginal text:\n${selectedText}`;
    case 'explain-text':
      return `请用简体中文解释以下内容，帮助理解其含义：\n\n${selectedText}`;
    default:
      return null;
  }
}

// --- Context Menu Handler ---

browser.contextMenus.onClicked.addListener(async (info, tab) => {
  const selectedText = info.selectionText;
  if (!selectedText) return;
  
  const settings = await getSettings();
  const prompt = buildPrompt(info.menuItemId, selectedText, settings);
  if (!prompt) return;
  
  // Notify content script to show loading indicator
  browser.tabs.sendMessage(tab.id, {
    action: 'showLoading',
    type: info.menuItemId
  });
  
  try {
    const result = await callClaudeAPI(prompt, settings);
    browser.tabs.sendMessage(tab.id, {
      action: 'showResult',
      result: result,
      originalText: selectedText,
      type: info.menuItemId
    });
  } catch (error) {
    browser.tabs.sendMessage(tab.id, {
      action: 'showError',
      error: error.message
    });
  }
});

// --- Keyboard Shortcut Handler ---
// Listens for Alt+C (translate) and Alt+E (explain) commands.

browser.commands.onCommand.addListener(async (command) => {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tabs[0]) return;
  
  const tab = tabs[0];
  
  try {
    // Request selected text from the content script
    const response = await browser.tabs.sendMessage(tab.id, {
      action: 'getSelectedText'
    });
    
    if (!response || !response.selectedText) return;
    
    const selectedText = response.selectedText;
    const settings = await getSettings();
    
    // Map command names to menu item IDs for prompt building
    const commandMap = {
      'translate-selection': 'translate-to-chinese',
      'explain-selection': 'explain-text'
    };
    
    const type = commandMap[command];
    if (!type) return;
    
    const prompt = buildPrompt(type, selectedText, settings);
    if (!prompt) return;
    
    browser.tabs.sendMessage(tab.id, { action: 'showLoading', type });
    
    const result = await callClaudeAPI(prompt, settings);
    browser.tabs.sendMessage(tab.id, {
      action: 'showResult',
      result: result,
      originalText: selectedText,
      type: type
    });
  } catch (error) {
    browser.tabs.sendMessage(tab.id, {
      action: 'showError',
      error: error.message || 'Shortcut execution failed'
    });
  }
});
