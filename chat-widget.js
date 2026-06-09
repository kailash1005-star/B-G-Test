/* ============================================================
   Black & Grey HR — Premium Floating Chat Widget
   Self-contained IIFE — drop-in ready
   ============================================================ */
(function () {
  'use strict';

  // ── Configuration ───────────────────────────────────────────
  const CONFIG = {
    apiEndpoint: 'http://localhost:3001',
    welcomeMessage:
      '👋 Hello! I\'m the Black & Grey HR assistant. I can help you learn about our recruitment services, find the right solution for your hiring needs, or answer questions about working with us. How can I help you today?',
    suggestions: [
      'What services do you offer?',
      'How can I hire talent?',
      'Tell me about ProCareer',
      'How do I contact you?',
    ],
    storageKey: 'bgchat_state',
    /** Known production base URLs that should be rewritten to current origin */
    productionBases: [
      'https://www.blackandgreyhr.com',
      'https://blackandgreyhr.com',
      'https://black-grey.com',
      'https://www.black-grey.com',
    ],
  };

  // ── SVG Icons ───────────────────────────────────────────────
  const ICONS = {
    chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    send: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
    sparkle: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L13.09 8.26L18 6L14.74 10.91L21 12L14.74 13.09L18 18L13.09 15.74L12 22L10.91 15.74L6 18L9.26 13.09L3 12L9.26 10.91L6 6L10.91 8.26L12 2Z"/></svg>`,
    page: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
    error: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
  };

  // ── State ───────────────────────────────────────────────────
  let isOpen = false;
  let isGenerating = false;
  let messages = []; // { role: 'user'|'model', content: string }
  let hasInteracted = false;

  // ── DOM refs ────────────────────────────────────────────────
  let widget, trigger, panel, messagesEl, inputEl, sendBtn, suggestionsEl;

  // ── Helpers ─────────────────────────────────────────────────

  /**
   * Create DOM element with attributes & children
   */
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => {
        if (k === 'className') node.className = v;
        else if (k === 'innerHTML') node.innerHTML = v;
        else if (k.startsWith('on')) node.addEventListener(k.slice(2).toLowerCase(), v);
        else node.setAttribute(k, v);
      });
    }
    children.flat().forEach((c) => {
      if (c == null) return;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }

  /**
   * Format time as HH:MM
   */
  function timeStamp() {
    const d = new Date();
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  /**
   * Resolve a source URL to work in the current environment.
   * Handles: relative paths ("/about"), production URLs, local dev.
   */
  function resolveSourceUrl(rawUrl) {
    if (!rawUrl || rawUrl === '#') return '#';

    // If it's already a relative path like "/about", prepend current origin
    if (rawUrl.startsWith('/')) {
      // Add .html for local file:// or simple server setups
      const base = window.location.origin;
      const path = rawUrl.endsWith('.html') ? rawUrl : rawUrl + '.html';
      return base + path;
    }

    // If it's a production URL, rewrite to current origin
    for (const prodBase of CONFIG.productionBases) {
      if (rawUrl.startsWith(prodBase)) {
        const relativePath = rawUrl.slice(prodBase.length);
        const path = relativePath.endsWith('.html') ? relativePath : relativePath + '.html';
        return window.location.origin + path;
      }
    }

    // Otherwise return as-is (already a full URL to somewhere else)
    return rawUrl;
  }

  /**
   * Clean up a page title for display in source citations.
   */
  function cleanSourceTitle(title) {
    if (!title) return 'Source';
    // Remove common brand suffixes
    return title
      .replace(/\s*[—|\-–]\s*Black\s*&\s*Grey\s*HR.*/i, '')
      .replace(/\s*[—|\-–]\s*B&G\s*HR.*/i, '')
      .trim() || title;
  }

  /**
   * Basic markdown-like rendering for bot messages.
   * Supports **bold**, line breaks, bullet lists, and auto-linked URLs.
   */
  function renderMarkdown(text) {
    if (!text) return '';

    // Escape HTML first
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Bold **text** or __text__
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/__(.+?)__/g, '<strong>$1</strong>');

    // Links [text](url)
    html = html.replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );

    // Auto-link bare URLs (not already inside an href)
    html = html.replace(
      /(?<!="|'>)(https?:\/\/[^\s<]+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
    );

    // Process lines for bullet points and paragraphs
    const lines = html.split('\n');
    let result = '';
    let inList = false;

    lines.forEach((line) => {
      const trimmed = line.trim();
      const bulletMatch = trimmed.match(/^[-*•]\s+(.+)/);

      if (bulletMatch) {
        if (!inList) {
          result += '<ul>';
          inList = true;
        }
        result += `<li>${bulletMatch[1]}</li>`;
      } else {
        if (inList) {
          result += '</ul>';
          inList = false;
        }
        if (trimmed === '') {
          result += '<br>';
        } else {
          result += `<p>${trimmed}</p>`;
        }
      }
    });

    if (inList) result += '</ul>';

    return result;
  }

  /**
   * Scroll messages area to bottom smoothly
   */
  function scrollToBottom() {
    requestAnimationFrame(() => {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    });
  }

  /**
   * Persist open state to localStorage
   */
  function saveState() {
    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify({ isOpen }));
    } catch (_) {
      /* silently ignore */
    }
  }

  /**
   * Load persisted state
   */
  function loadState() {
    try {
      const data = JSON.parse(localStorage.getItem(CONFIG.storageKey));
      return data || {};
    } catch (_) {
      return {};
    }
  }

  // ── Build DOM ───────────────────────────────────────────────

  function buildWidget() {
    // Root container
    widget = el('div', { className: 'bgchat-widget', 'aria-label': 'Chat widget' });

    // — Trigger button —
    trigger = el(
      'button',
      {
        className: 'bgchat-trigger',
        'aria-label': 'Open chat',
        'aria-expanded': 'false',
        onClick: togglePanel,
      },
      el('span', { className: 'bgchat-trigger-icon bgchat-trigger-icon--chat', innerHTML: ICONS.chat }),
      el('span', { className: 'bgchat-trigger-icon bgchat-trigger-icon--close', innerHTML: ICONS.close })
    );

    // — Panel —
    panel = el('div', {
      className: 'bgchat-panel',
      role: 'dialog',
      'aria-label': 'Chat with Black & Grey HR',
    });

    // Header
    const header = el(
      'div',
      { className: 'bgchat-header' },
      el(
        'div',
        { className: 'bgchat-header-info' },
        el('div', { className: 'bgchat-header-avatar', innerHTML: ICONS.sparkle }),
        el(
          'div',
          { className: 'bgchat-header-text' },
          el('div', { className: 'bgchat-header-title' }, 'Black & Grey HR'),
          el('div', { className: 'bgchat-header-subtitle' }, 'AI Assistant')
        )
      ),
      el('button', {
        className: 'bgchat-header-close',
        'aria-label': 'Close chat',
        innerHTML: ICONS.close,
        onClick: () => togglePanel(false),
      })
    );

    // Messages area
    messagesEl = el('div', {
      className: 'bgchat-messages',
      role: 'log',
      'aria-live': 'polite',
      'aria-label': 'Chat messages',
    });

    // Quick suggestions
    suggestionsEl = el('div', { className: 'bgchat-suggestions' });
    CONFIG.suggestions.forEach((text) => {
      suggestionsEl.appendChild(
        el('button', {
          className: 'bgchat-suggestion',
          onClick: () => handleSuggestion(text),
        }, text)
      );
    });

    // Input area
    inputEl = el('textarea', {
      className: 'bgchat-input',
      placeholder: 'Type your message…',
      rows: '1',
      'aria-label': 'Message input',
      onKeydown: handleInputKeydown,
      onInput: autoResize,
    });

    sendBtn = el('button', {
      className: 'bgchat-send',
      'aria-label': 'Send message',
      innerHTML: ICONS.send,
      onClick: () => sendMessage(),
    });

    const inputArea = el(
      'div',
      { className: 'bgchat-input-area' },
      el('div', { className: 'bgchat-input-wrap' }, inputEl),
      sendBtn
    );

    // Footer
    const footer = el('div', { className: 'bgchat-footer' }, 'Powered by Black & Grey HR');

    // Assemble panel
    panel.append(header, messagesEl, suggestionsEl, inputArea, footer);

    // Assemble widget
    widget.append(trigger, panel);
    document.body.appendChild(widget);
  }

  // ── Toggle Panel ────────────────────────────────────────────

  function togglePanel(forceState) {
    isOpen = typeof forceState === 'boolean' ? forceState : !isOpen;
    widget.classList.toggle('bgchat-open', isOpen);
    trigger.setAttribute('aria-expanded', String(isOpen));
    trigger.setAttribute('aria-label', isOpen ? 'Close chat' : 'Open chat');

    if (isOpen) {
      // Show welcome message on first open
      if (!hasInteracted && messages.length === 0) {
        addBotMessage(CONFIG.welcomeMessage);
      }
      // Focus input
      setTimeout(() => inputEl.focus(), 350);
    }

    saveState();
  }

  // ── Keyboard Handling ───────────────────────────────────────

  function handleInputKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function handleGlobalKeydown(e) {
    if (e.key === 'Escape' && isOpen) {
      togglePanel(false);
    }
  }

  // ── Auto-Resize Textarea ───────────────────────────────────

  function autoResize() {
    inputEl.style.height = 'auto';
    inputEl.style.overflowY = 'hidden';
    const scrollH = inputEl.scrollHeight;
    const maxH = 100;
    if (scrollH > maxH) {
      inputEl.style.height = maxH + 'px';
      inputEl.style.overflowY = 'auto';
    } else {
      inputEl.style.height = scrollH + 'px';
    }
  }

  // ── Quick Suggestions ──────────────────────────────────────

  function handleSuggestion(text) {
    hideSuggestions();
    sendMessage(text);
  }

  function hideSuggestions() {
    if (suggestionsEl) {
      suggestionsEl.style.display = 'none';
    }
  }

  // ── Message Rendering ──────────────────────────────────────

  /**
   * Add a user message bubble to the UI
   */
  function addUserMessage(text) {
    const msgEl = el(
      'div',
      { className: 'bgchat-msg bgchat-msg--user' },
      el(
        'div',
        { className: 'bgchat-msg-content' },
        el('div', { className: 'bgchat-msg-bubble' }, text),
        el('div', { className: 'bgchat-msg-time' }, timeStamp())
      )
    );
    messagesEl.appendChild(msgEl);
    scrollToBottom();
  }

  /**
   * Add a bot message bubble (optionally with streaming support).
   * Returns an object with update / finalize methods for streaming.
   */
  function addBotMessage(text, streaming) {
    const bubble = el('div', { className: 'bgchat-msg-bubble' });
    const timeEl = el('div', { className: 'bgchat-msg-time' }, timeStamp());
    const contentEl = el('div', { className: 'bgchat-msg-content' }, bubble, timeEl);

    const msgEl = el(
      'div',
      { className: 'bgchat-msg bgchat-msg--bot' },
      el('div', { className: 'bgchat-msg-avatar', innerHTML: ICONS.sparkle }),
      contentEl
    );

    if (streaming) {
      // Add blinking cursor for streaming
      bubble.innerHTML = '<span class="bgchat-cursor"></span>';
    } else {
      bubble.innerHTML = renderMarkdown(text);
    }

    messagesEl.appendChild(msgEl);
    scrollToBottom();

    // Return handle for streaming updates
    return {
      element: msgEl,
      contentEl,
      bubble,
      rawText: streaming ? '' : text,

      /** Append a text chunk during streaming */
      appendText(chunk) {
        this.rawText += chunk;
        bubble.innerHTML = renderMarkdown(this.rawText) + '<span class="bgchat-cursor"></span>';
        scrollToBottom();
      },

      /** Finalize the message (remove cursor, add sources) */
      finalize(sources) {
        bubble.innerHTML = renderMarkdown(this.rawText);

        if (sources && sources.length > 0) {
          const sourcesEl = el('div', { className: 'bgchat-sources' });
          sources.forEach((src) => {
            const rawUrl = src.url || src.link || '#';
            const resolvedUrl = resolveSourceUrl(rawUrl);
            const title = cleanSourceTitle(src.title || src.name) || 'Source';
            sourcesEl.appendChild(
              el('a', {
                className: 'bgchat-source-link',
                href: resolvedUrl,
                target: '_blank',
                rel: 'noopener noreferrer',
                title: title,
                innerHTML: ICONS.page,
              }, ` ${title}`)
            );
          });
          bubble.appendChild(sourcesEl);
        }

        scrollToBottom();
      },
    };
  }

  /**
   * Show typing indicator
   */
  function showTyping() {
    const typing = el(
      'div',
      { className: 'bgchat-typing', id: 'bgchat-typing' },
      el('div', { className: 'bgchat-msg-avatar', innerHTML: ICONS.sparkle }),
      el(
        'div',
        { className: 'bgchat-typing-bubble' },
        el('div', { className: 'bgchat-typing-dot' }),
        el('div', { className: 'bgchat-typing-dot' }),
        el('div', { className: 'bgchat-typing-dot' })
      )
    );
    messagesEl.appendChild(typing);
    scrollToBottom();
  }

  /**
   * Remove typing indicator
   */
  function hideTyping() {
    const typing = document.getElementById('bgchat-typing');
    if (typing) typing.remove();
  }

  /**
   * Show error message with retry
   */
  function showError(lastUserMsg) {
    const retryBtn = el('button', {
      className: 'bgchat-error-retry',
      onClick: () => {
        errorEl.remove();
        sendMessage(lastUserMsg, true);
      },
    }, 'Retry');

    const errorEl = el(
      'div',
      { className: 'bgchat-error', role: 'alert' },
      el('span', { innerHTML: ICONS.error, style: 'display:flex;flex-shrink:0;width:16px;height:16px;' }),
      el('span', null, 'Something went wrong. Please try again.'),
      retryBtn
    );

    messagesEl.appendChild(errorEl);
    scrollToBottom();
  }

  // ── Set Generating State ───────────────────────────────────

  function setGenerating(value) {
    isGenerating = value;
    inputEl.disabled = value;
    sendBtn.disabled = value;
    if (!value) {
      inputEl.focus();
    }
  }

  // ── Send Message & SSE Streaming ───────────────────────────

  async function sendMessage(text, isRetry) {
    const msg = (text || inputEl.value).trim();
    if (!msg || isGenerating) return;

    // Clear input
    if (!text) {
      inputEl.value = '';
      autoResize();
    }

    // Hide suggestions after first interaction
    if (!hasInteracted) {
      hasInteracted = true;
      hideSuggestions();
    }

    // Add user message to UI
    addUserMessage(msg);

    // Add to history
    messages.push({ role: 'user', content: msg });

    // Set generating state
    setGenerating(true);

    // Show typing indicator
    showTyping();

    // Prepare history for API (exclude current message — it's in `message` field)
    const historyForApi = messages.slice(0, -1).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const response = await fetch(`${CONFIG.apiEndpoint}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msg,
          history: historyForApi,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      // Hide typing, create streaming bot message
      hideTyping();
      const botMsg = addBotMessage('', true);

      // Read SSE stream
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let sources = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Process complete SSE lines
        const lines = buffer.split('\n');
        // Keep the last potentially incomplete line in the buffer
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) continue;

          const data = trimmed.slice(5).trim();

          // Check for [DONE] signal
          if (data === '[DONE]') {
            botMsg.finalize(sources);
            messages.push({ role: 'model', content: botMsg.rawText });
            setGenerating(false);
            continue;
          }

          // Parse JSON data
          try {
            const parsed = JSON.parse(data);

            if (parsed.type === 'text' && parsed.content) {
              botMsg.appendText(parsed.content);
            } else if (parsed.text) {
              botMsg.appendText(parsed.text);
            }

            if (parsed.type === 'sources' && parsed.sources) {
              sources = parsed.sources;
            } else if (parsed.sources) {
              sources = parsed.sources;
            }

            if (parsed.type === 'error') {
              throw new Error(parsed.message || 'Server error');
            }
          } catch (parseErr) {
            if (parseErr.message && parseErr.message !== 'Server error' && !parseErr.message.startsWith('Unexpected')) {
              throw parseErr;
            }
            // Skip malformed JSON lines
          }
        }
      }

      // Safety: ensure generating is turned off even if [DONE] wasn't received
      if (isGenerating) {
        botMsg.finalize(sources);
        messages.push({ role: 'model', content: botMsg.rawText });
        setGenerating(false);
      }
    } catch (err) {
      console.error('[BGChat] Error:', err);
      hideTyping();
      setGenerating(false);

      // Remove the user message from history so retry can re-add it
      if (!isRetry) {
        messages.pop();
      }

      showError(msg);
    }
  }

  // ── Initialize ─────────────────────────────────────────────

  function init() {
    buildWidget();

    // Global keyboard handler
    document.addEventListener('keydown', handleGlobalKeydown);

    // Restore previous open state (optional)
    const saved = loadState();
    if (saved.isOpen) {
      // Small delay so the page finishes loading first
      setTimeout(() => togglePanel(true), 500);
    }
  }

  // ── Boot ────────────────────────────────────────────────────

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
