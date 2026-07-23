// ==UserScript==
// @name         反网暴 - 抖音网暴AI文明反制助手
// @namespace    http://tampermonkey.net/
// @version      1.1
// @description  在抖音聊天/评论页注入AI反击面板，实时抓取恶评并一键/自动生成文明回怼话术。支持可视化元素拾取，永不失效！
// @author       Antigravity
// @match        https://www.douyin.com/chat*
// @match        https://www.douyin.com/*
// @match        https://creator.douyin.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=douyin.com
// @grant        GM_xmlhttpRequest
// @connect      localhost
// ==/UserScript==

(function() {
  'use strict';

  // --- Constants ---
  const LOCAL_SERVER = 'http://localhost:3000/api/qwen';
  
  // --- Safe Local Storage Wrapper to prevent SecurityErrors in sandboxed extensions ---
  const safeLocalStorage = {
    getItem: function(key) {
      try {
        return localStorage.getItem(key);
      } catch (e) {
        return null;
      }
    },
    setItem: function(key, val) {
      try {
        localStorage.setItem(key, val);
      } catch (e) {}
    }
  };

  // --- Script State ---
  let state = {
    enabled: safeLocalStorage.getItem('fwanbao_enabled') === 'true',
    mode: safeLocalStorage.getItem('fwanbao_mode') || 'semi',        // 'semi' (fill but wait) | 'auto' (fill and send)
    tone: safeLocalStorage.getItem('fwanbao_tone') || 'logic',       // 'logic' | 'humor' | 'empathy' | 'official'
    apiKey: '',          // Hydrated from main app
    apiEndpoint: '',     // Hydrated from main app
    model: 'qwen-plus',  // Hydrated from main app
    
    // In-page Element Bindings
    customAbuseSelector: null,
    customAbuseClass: null,
    customInputSelector: null,
    
    // Status
    serverConnected: false,
    lastDetectedText: '',
    generatedReply: '',
    
    // UI elements references
    pickerActive: null, // 'abuse' | 'input' | null
    hoveredElement: null
  };

  // Helper to verify document.body is present before rendering UI elements
  function runWithBody(fn) {
    if (document.body) {
      fn();
    } else {
      const observer = new MutationObserver((mutations, obs) => {
        if (document.body) {
          obs.disconnect();
          fn();
        }
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  // Run initial setup (check if document is already loaded to avoid missing load event)
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    runWithBody(() => setTimeout(initAssistant, 1500));
  } else {
    window.addEventListener('load', () => {
      runWithBody(() => setTimeout(initAssistant, 1500));
    });
  }

  function initAssistant() {
    // Mount the panel directly on matching pages

    injectStyles();
    createFloatingPanel();
    checkServerConnection();
    startMessageObserver();
    
    console.log('[反网暴] 助手初始化成功！');
  }

  // --- Inject Custom CSS Styles ---
  function injectStyles() {
    const style = document.createElement('style');
    style.innerHTML = `
      /* Injected CSS for FanWanBao Panel */
      #fwanbao-float-trigger {
        position: fixed;
        bottom: 140px;
        right: 25px;
        width: 50px;
        height: 50px;
        border-radius: 25px;
        background: linear-gradient(135deg, #8a2be2, #00f0ff);
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 16px;
        cursor: pointer;
        box-shadow: 0 4px 15px rgba(138, 43, 226, 0.4);
        z-index: 2147483647;
        transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        border: 2px solid rgba(255,255,255,0.2);
        font-family: system-ui, sans-serif;
      }
      #fwanbao-float-trigger:hover {
        transform: scale(1.1) rotate(5deg);
        box-shadow: 0 6px 20px rgba(0, 240, 255, 0.6);
      }
      
      #fwanbao-panel {
        position: fixed;
        bottom: 140px;
        right: 20px;
        width: 320px;
        background: rgba(18, 20, 28, 0.95);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(0, 240, 255, 0.2);
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5), 0 0 20px rgba(138, 43, 226, 0.15);
        border-radius: 16px;
        z-index: 2147483646;
        display: none;
        flex-direction: column;
        overflow: hidden;
        font-family: system-ui, -apple-system, sans-serif;
        color: #f1f2f6;
        animation: fwanbao-fade-in 0.3s ease;
      }
      @keyframes fwanbao-fade-in {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      
      .fwanbao-header {
        padding: 12px 16px;
        background: rgba(255, 255, 255, 0.03);
        border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        display: flex;
        justify-content: space-between;
        align-items: center;
        cursor: move;
      }
      .fwanbao-title {
        font-size: 14px;
        font-weight: 700;
        background: linear-gradient(90deg, #fff, #00f0ff);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .fwanbao-status {
        font-size: 10px;
        padding: 2px 6px;
        border-radius: 10px;
        background: rgba(255, 42, 95, 0.15);
        color: #ff2a5f;
        border: 1px solid rgba(255, 42, 95, 0.3);
      }
      .fwanbao-status.connected {
        background: rgba(0, 255, 136, 0.1);
        color: #00ff88;
        border-color: rgba(0, 255, 136, 0.3);
      }
      
      .fwanbao-body {
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      
      .fwanbao-section-title {
        font-size: 11px;
        text-transform: uppercase;
        color: rgba(255,255,255,0.4);
        letter-spacing: 0.5px;
        margin-bottom: 4px;
        display: flex;
        justify-content: space-between;
      }
      
      .fwanbao-textbox {
        background: rgba(0,0,0,0.3);
        border: 1px solid rgba(255,255,255,0.08);
        border-radius: 8px;
        padding: 8px;
        font-size: 12px;
        min-height: 48px;
        max-height: 80px;
        overflow-y: auto;
        word-break: break-all;
        color: #d1d2d6;
        line-height: 1.4;
      }
      
      /* Control Grid */
      .fwanbao-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      
      .fwanbao-btn {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 6px;
        color: #fff;
        padding: 8px;
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s;
        text-align: center;
      }
      .fwanbao-btn:hover {
        background: rgba(255,255,255,0.1);
        border-color: rgba(0, 240, 255, 0.3);
      }
      .fwanbao-btn.active {
        background: rgba(0, 240, 255, 0.15);
        border-color: #00f0ff;
        color: #00f0ff;
      }
      
      /* Styles / Tone list */
      .fwanbao-select {
        background: rgba(0,0,0,0.4);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 6px;
        color: #fff;
        padding: 6px;
        font-size: 12px;
        outline: none;
      }
      
      .fwanbao-switch {
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: rgba(255,255,255,0.02);
        padding: 8px 12px;
        border-radius: 8px;
        border: 1px solid rgba(255,255,255,0.05);
      }
      .fwanbao-switch span {
        font-size: 12px;
      }
      .switch-toggle {
        position: relative;
        display: inline-block;
        width: 34px;
        height: 20px;
      }
      .switch-toggle input {
        opacity: 0;
        width: 0;
        height: 0;
      }
      .slider {
        position: absolute;
        cursor: pointer;
        top: 0; left: 0; right: 0; bottom: 0;
        background-color: rgba(255,255,255,0.1);
        transition: .3s;
        border-radius: 20px;
      }
      .slider:before {
        position: absolute;
        content: "";
        height: 14px;
        width: 14px;
        left: 3px;
        bottom: 3px;
        background-color: white;
        transition: .3s;
        border-radius: 50%;
      }
      input:checked + .slider {
        background-color: #8a2be2;
      }
      input:checked + .slider:before {
        transform: translateX(14px);
        background-color: #00f0ff;
      }
      
      .fwanbao-btn-action {
        background: linear-gradient(135deg, #8a2be2, #ff007f);
        border: none;
        border-radius: 8px;
        color: #fff;
        padding: 10px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        box-shadow: 0 4px 10px rgba(138, 43, 226, 0.2);
        transition: all 0.2s;
      }
      .fwanbao-btn-action:hover {
        transform: translateY(-1px);
        box-shadow: 0 6px 15px rgba(138, 43, 226, 0.4);
      }
      
      /* Element Picker overlay class */
      .fwanbao-picker-highlight {
        outline: 2px solid #00f0ff !important;
        outline-offset: -2px !important;
        background-color: rgba(0, 240, 255, 0.08) !important;
        cursor: crosshair !important;
      }
    `;
    document.head.appendChild(style);
  }

  // --- Create & Injected UI Panels ---
  function createFloatingPanel() {
    // 1. Floating trigger button
    const trigger = document.createElement('div');
    trigger.id = 'fwanbao-float-trigger';
    trigger.innerText = '反击';
    trigger.addEventListener('click', togglePanel);
    document.body.appendChild(trigger);

    // 2. Main overlay panel
    const panel = document.createElement('div');
    panel.id = 'fwanbao-panel';
    panel.innerHTML = `
      <div class="fwanbao-header">
        <div class="fwanbao-title">反网暴对线助手</div>
        <div class="fwanbao-status" id="fwanbao-status-indicator">服务已断开</div>
      </div>
      <div class="fwanbao-body">
        <!-- Enable Toggle -->
        <div class="fwanbao-switch">
          <span>开启智能文明反制</span>
          <label class="switch-toggle">
            <input type="checkbox" id="fwanbao-enable-toggle">
            <span class="slider"></span>
          </label>
        </div>
        
        <!-- Target Selectors -->
        <div class="fwanbao-section-title">定位目标 (失效时手动绑定)</div>
        <div class="fwanbao-grid">
          <button class="fwanbao-btn" id="fwanbao-btn-pick-abuse">🎯 选择喷子消息</button>
          <button class="fwanbao-btn" id="fwanbao-btn-pick-input">🎯 选择输入框</button>
        </div>

        <!-- Style and Mode -->
        <div class="fwanbao-grid">
          <div style="display: flex; flex-direction: column; gap: 4px;">
            <div class="fwanbao-section-title">反制风格</div>
            <select class="fwanbao-select" id="fwanbao-select-tone">
              <option value="logic">降维打击</option>
              <option value="humor">幽默讽刺</option>
              <option value="empathy">魔法反弹</option>
              <option value="official">官方警告</option>
            </select>
          </div>
          <div style="display: flex; flex-direction: column; gap: 4px;">
            <div class="fwanbao-section-title">反制模式</div>
            <select class="fwanbao-select" id="fwanbao-select-mode">
              <option value="semi">半自动(仅填充)</option>
              <option value="auto">全自动(自动秒发)</option>
            </select>
          </div>
        </div>

        <!-- Message Box -->
        <div class="fwanbao-section-title">抓取网暴言论</div>
        <div class="fwanbao-textbox" id="fwanbao-box-detected">等待新消息...</div>

        <!-- Generated Counter -->
        <div class="fwanbao-section-title">AI文明回怼话术</div>
        <div class="fwanbao-textbox" id="fwanbao-box-reply">等待生成...</div>

        <!-- Action Trigger -->
        <button class="fwanbao-btn-action" id="fwanbao-btn-trigger-action">
          🚀 立即生成并反制
        </button>
      </div>
    `;
    document.body.appendChild(panel);

    // Populate initial values from persisted state
    const enableToggle = document.getElementById('fwanbao-enable-toggle');
    const selectTone = document.getElementById('fwanbao-select-tone');
    const selectMode = document.getElementById('fwanbao-select-mode');

    enableToggle.checked = state.enabled;
    selectTone.value = state.tone;
    selectMode.value = state.mode;

    // Bind panel element events
    enableToggle.addEventListener('change', (e) => {
      state.enabled = e.target.checked;
      safeLocalStorage.setItem('fwanbao_enabled', state.enabled);
      showToast(state.enabled ? "已开启实时反制监控" : "已暂停实时反制监控");
    });
    
    document.getElementById('fwanbao-btn-pick-abuse').addEventListener('click', () => startElementPicker('abuse'));
    document.getElementById('fwanbao-btn-pick-input').addEventListener('click', () => startElementPicker('input'));
    
    selectTone.addEventListener('change', (e) => {
      state.tone = e.target.value;
      safeLocalStorage.setItem('fwanbao_tone', state.tone);
    });
    
    selectMode.addEventListener('change', (e) => {
      state.mode = e.target.value;
      safeLocalStorage.setItem('fwanbao_mode', state.mode);
    });

    document.getElementById('fwanbao-btn-trigger-action').addEventListener('click', () => {
      manualTriggerCounter();
    });

    makeElementDraggable(panel);
  }

  // --- Make Panel Draggable Logic ---
  function makeElementDraggable(el) {
    const header = el.querySelector('.fwanbao-header');
    if (!header) return;

    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    header.onmousedown = dragMouseDown;

    function dragMouseDown(e) {
      e = e || window.event;
      // Skip dragging if user is clicking buttons in the header
      if (e.target.closest('button') || e.target.closest('.fwanbao-status')) return;

      e.preventDefault();
      pos3 = e.clientX;
      pos4 = e.clientY;
      document.onmouseup = closeDragElement;
      document.onmousemove = elementDrag;
    }

    function elementDrag(e) {
      e = e || window.event;
      e.preventDefault();
      pos1 = pos3 - e.clientX;
      pos2 = pos4 - e.clientY;
      pos3 = e.clientX;
      pos4 = e.clientY;

      const rect = el.getBoundingClientRect();
      
      // Convert layout properties to absolute left/top on first drag
      el.style.bottom = 'auto';
      el.style.right = 'auto';
      el.style.top = (rect.top - pos2) + 'px';
      el.style.left = (rect.left - pos1) + 'px';
    }

    function closeDragElement() {
      document.onmouseup = null;
      document.onmousemove = null;
    }
  }

  function togglePanel() {
    const panel = document.getElementById('fwanbao-panel');
    if (panel.style.display === 'flex') {
      panel.style.display = 'none';
    } else {
      panel.style.display = 'flex';
      checkServerConnection(); // query server status on open
    }
  }

  // --- Network Connection Check ---
  function checkServerConnection() {
    const statusText = document.getElementById('fwanbao-status-indicator');
    
    // Make a simple ping request to local server health check endpoint
    GM_xmlhttpRequest({
      method: "GET",
      url: LOCAL_SERVER.replace('/qwen', '/ping'),
      onload: function(response) {
        if (response.status === 200) {
          state.serverConnected = true;
          statusText.innerText = "服务已连接";
          statusText.className = "fwanbao-status connected";
        } else {
          setDisconnected(statusText);
        }
      },
      onerror: function() {
        setDisconnected(statusText);
      }
    });
  }

  function setDisconnected(el) {
    state.serverConnected = false;
    el.innerText = "未连接本地服务";
    el.className = "fwanbao-status";
  }

  // --- Interactive Element Selector (Picker) ---
  function startElementPicker(type) {
    if (state.pickerActive) return;
    
    state.pickerActive = type;
    togglePanel(); // close sidebar so user can click elements
    showToast(type === 'abuse' ? "🎯 请点击页面上的网暴消息文本" : "🎯 请点击页面的文字输入框");

    // Bind event listeners on document
    document.addEventListener('mouseover', handlePickerMouseOver, true);
    document.addEventListener('click', handlePickerClick, true);
  }

  function handlePickerMouseOver(e) {
    if (state.hoveredElement) {
      state.hoveredElement.classList.remove('fwanbao-picker-highlight');
    }
    state.hoveredElement = e.target;
    state.hoveredElement.classList.add('fwanbao-picker-highlight');
  }

  function handlePickerClick(e) {
    e.preventDefault();
    e.stopPropagation();

    // Clean highlighting
    if (state.hoveredElement) {
      state.hoveredElement.classList.remove('fwanbao-picker-highlight');
    }

    const type = state.pickerActive;
    state.pickerActive = null;

    // Unbind listeners
    document.removeEventListener('mouseover', handlePickerMouseOver, true);
    document.removeEventListener('click', handlePickerClick, true);

    if (type === 'abuse') {
      state.customAbuseSelector = e.target;
      state.customAbuseClass = e.target.className || null;
      const text = e.target.innerText.trim();
      document.getElementById('fwanbao-box-detected').innerText = text;
      showToast("✅ 已成功绑定该消息元素！");
    } else if (type === 'input') {
      state.customInputSelector = e.target;
      showToast("✅ 已成功绑定输入框！");
    }

    togglePanel(); // reopen panel
  }

  // --- Message Observer Logic (Scraping) ---
  function startMessageObserver() {
    // Poll the page regularly to detect changes (fallback to MutationObserver)
    setInterval(() => {
      if (!state.enabled || state.pickerActive) return;
      
      const abuseText = detectLatestAbusiveMessage();
      if (abuseText && abuseText !== state.lastDetectedText) {
        state.lastDetectedText = abuseText;
        document.getElementById('fwanbao-box-detected').innerText = abuseText;
        
        // Auto trigger generation!
        generateAutoResponse(abuseText);
      }
    }, 1500);
  }

  function detectLatestAbusiveMessage() {
    // If user manually bound an element, scrape that dynamically by class if available
    if (state.customAbuseSelector) {
      if (state.customAbuseClass) {
        const bubbles = document.getElementsByClassName(state.customAbuseClass);
        if (bubbles.length > 0) {
          return bubbles[bubbles.length - 1].innerText.trim();
        }
      }
      return state.customAbuseSelector.innerText.trim();
    }

    // Find the message scroll container first using exact Douyin DevTools classes
    const container = document.querySelector(
      '.messageMessageListwrapper, [class*="messageMessageListwrapper" i], [class*="MessageList" i], [class*="chat-record" i]'
    );
    let rows = [];
    if (container) {
      rows = Array.from(container.children);
    } else {
      rows = document.querySelectorAll(
        '[class*="messageMessageRow"], [class*="messageMessageItem"], [class*="message-item" i], [class*="chat-msg" i]'
      );
    }
    
    if (rows.length > 0) {
      let lastKnownDirection = null; // 'incoming' or 'outgoing'

      // Traverse backwards from the latest row to find the true incoming message
      for (let i = rows.length - 1; i >= 0; i--) {
        const row = rows[i];
        
        // Find avatar image and text element inside the row
        const avatar = row.querySelector('img, [class*="avatar" i], [class*="Avatar" i]');
        const textEl = row.querySelector('[class*="text" i], [class*="content" i], [class*="bubble" i]') || row;
        
        // Skip system status, timestamps, read indicators
        const classStr = row.className ? row.className.toLowerCase() : '';
        const textVal = textEl.innerText ? textEl.innerText.trim() : '';
        if (
          classStr.includes('system') || 
          classStr.includes('time') || 
          classStr.includes('status') || 
          textVal === '已读' || 
          textVal === '未读' ||
          textVal.includes('收件')
        ) {
          continue;
        }
        
        let isOutgoing = false;
        
        if (avatar) {
          // Compare horizontal positions of avatar and text bubble
          const avatarRect = avatar.getBoundingClientRect();
          const textRect = textEl.getBoundingClientRect();
          
          if (avatarRect.left > textRect.left) {
            isOutgoing = true; // Avatar on the right -> Outgoing
            lastKnownDirection = 'outgoing';
          } else {
            isOutgoing = false; // Avatar on the left -> Incoming
            lastKnownDirection = 'incoming';
          }
        } else {
          // No avatar: inherit the direction of the consecutive message row below it
          if (lastKnownDirection !== null) {
            isOutgoing = (lastKnownDirection === 'outgoing');
          } else {
            // Hard fallback if no direction has been determined yet (e.g. at the absolute end of the list)
            const parentClassStr = row.parentElement && row.parentElement.className ? row.parentElement.className.toLowerCase() : '';
            isOutgoing = classStr.includes('self') || 
                         classStr.includes('my') ||
                         classStr.includes('right') ||
                         classStr.includes('send') ||
                         parentClassStr.includes('self') ||
                         parentClassStr.includes('my') ||
                         parentClassStr.includes('right') ||
                         parentClassStr.includes('send') ||
                         window.getComputedStyle(row).flexDirection === 'row-reverse' ||
                         window.getComputedStyle(row).justifyContent === 'flex-end';
            lastKnownDirection = isOutgoing ? 'outgoing' : 'incoming';
          }
        }
        
        if (!isOutgoing && textVal) {
          return textVal;
        }
      }
    }

    // Alternate strategy: just grab creator center comments list (creator center comments page)
    const commentItems = document.querySelectorAll('[class*="comment-item" i], [class*="comment-content" i]');
    if (commentItems.length > 0) {
      return commentItems[commentItems.length - 1].innerText.trim();
    }

    return '';
  }

  // --- Execute counter generation ---
  function manualTriggerCounter() {
    const detectedText = document.getElementById('fwanbao-box-detected').innerText;
    if (detectedText === '等待新消息...' || !detectedText) {
      showToast("⚠️ 没有捕获到任何消息！请点击'选择喷子消息'进行绑定。");
      return;
    }
    
    generateAutoResponse(detectedText);
  }

  function generateAutoResponse(abuseText) {
    if (!state.serverConnected) {
      showToast("❌ 未连接到本地反网暴服务，请检查服务器是否启动。");
      return;
    }

    const replyBox = document.getElementById('fwanbao-box-reply');
    replyBox.innerText = 'AI 正在思考中...';

    // Query our local CORS proxy endpoint
    GM_xmlhttpRequest({
      method: "POST",
      url: LOCAL_SERVER,
      headers: { "Content-Type": "application/json" },
      data: JSON.stringify({
        // Retrieve local storage key/config from the webpage if available
        apiKey: localStorage.getItem('qwen_api_key') || '',
        model: localStorage.getItem('qwen_model') || 'qwen-plus',
        apiEndpoint: localStorage.getItem('qwen_api_endpoint') || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        messages: [
          { 
            role: "system", 
            content: `你是一个高情商的文明回怼大师。根据用户指定的风格，写一段零脏话、合规不引战、极具杀伤力、字数在80字以内的回怼。风格是：${state.tone === 'logic' ? '冷静拆解逻辑谬误' : state.tone === 'humor' ? '极度幽默反讽自嘲' : state.tone === 'empathy' ? '反向心理关怀暴击' : '官方社区规章及法律底线警告'}。只输出回怼回复，不要带任何解释。`
          },
          { role: "user", content: `喷子的恶评：“${abuseText}”` }
        ]
      }),
      onload: function(response) {
        if (response.status === 200) {
          const data = JSON.parse(response.responseText);
          const reply = data.choices[0].message.content.trim();
          
          state.generatedReply = reply;
          replyBox.innerText = reply;
          
          // Write/Auto-type to input
          typeReplyIntoDouyin(reply);
        } else {
          replyBox.innerText = '生成失败，服务返回错误。';
        }
      },
      onerror: function() {
        replyBox.innerText = '连接服务器失败。';
      }
    });
  }

  // Write content to Douyin rich text inputs with full React state sync
  function typeReplyIntoDouyin(text) {
    // 1. Identify input element
    let inputEl = state.customInputSelector;
    if (inputEl) {
      // Find contenteditable parent root if user clicked inner element
      const contentEditableParent = inputEl.closest('[contenteditable="true"]');
      if (contentEditableParent) {
        inputEl = contentEditableParent;
      }
    } else {
      // Query exact Douyin DevTools editor container
      const editableDivs = document.querySelectorAll(
        '[data-e2e="msg_input"] div[contenteditable="true"], .messageEditorinChatEditorcontainer div[contenteditable="true"], div[contenteditable="true"]'
      );
      for (let div of editableDivs) {
        const rect = div.getBoundingClientRect();
        if (rect.width > 50 && rect.height > 15 && window.getComputedStyle(div).display !== 'none' && window.getComputedStyle(div).visibility !== 'hidden') {
          inputEl = div;
          break;
        }
      }

      if (!inputEl) {
        inputEl = document.querySelector('textarea[class*="chat"]') ||
                  document.querySelector('input[class*="chat"]');
      }
    }

    if (!inputEl) {
      showToast("⚠️ 未定位到输入框，请使用'选择输入框'手动绑定！");
      return;
    }

    // 2. Type text with Multi-layered React State Synchronizers
    if (inputEl.tagName === 'INPUT' || inputEl.tagName === 'TEXTAREA') {
      inputEl.value = text;
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      inputEl.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      inputEl.focus();
      
      // Clear current content
      try {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(inputEl);
        selection.removeAllRanges();
        selection.addRange(range);
      } catch(e) {}

      // Method A: ClipboardEvent (Paste event simulation - #1 most effective for React/Slate/Lexical)
      try {
        const dt = new DataTransfer();
        dt.setData('text/plain', text);
        const pasteEvent = new ClipboardEvent('paste', {
          clipboardData: dt,
          bubbles: true,
          cancelable: true
        });
        inputEl.dispatchEvent(pasteEvent);
      } catch(e) {}

      // Method B: Native ExecCommand insertText
      document.execCommand('insertText', false, text);

      // Method C: InputEvents with insertText type
      try {
        inputEl.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertText', data: text, bubbles: true, cancelable: true }));
        inputEl.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: text, bubbles: true, cancelable: true }));
      } catch(e) {}

      // Method D: Fallback assignment
      if (!inputEl.innerText || !inputEl.innerText.includes(text)) {
        inputEl.innerText = text;
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }

    showToast("✅ 已自动填充文明回怼话术！");

    // 3. Handle Auto Send
    if (state.mode === 'auto') {
      setTimeout(() => {
        triggerSendAction();
      }, 800);
    }
  }

  let isSendingLock = false;

  function triggerSendAction() {
    if (isSendingLock) return;
    isSendingLock = true;
    setTimeout(() => { isSendingLock = false; }, 3000);

    let inputEl = state.customInputSelector;
    if (inputEl) {
      const contentEditableParent = inputEl.closest('[contenteditable="true"]');
      if (contentEditableParent) inputEl = contentEditableParent;
    } else {
      const editableDivs = document.querySelectorAll('div[contenteditable="true"]');
      for (let div of editableDivs) {
        const rect = div.getBoundingClientRect();
        if (rect.width > 50 && rect.height > 15 && window.getComputedStyle(div).display !== 'none') {
          inputEl = div;
          break;
        }
      }
    }

    // Strategy 0: Exact Douyin DevTools send button SVG selector (.c2c-send-msg-btn)
    let sendBtn = document.querySelector(
      '.c2c-send-msg-btn, .messageMsgInputpublishRedBtn, [class*="c2c-send-msg-btn"], [class*="publishRedBtn"], svg[class*="publishBtn" i]'
    );

    if (!sendBtn) {
      // Strategy 1: Find candidate send button elements including svg tags
      const candidates = document.querySelectorAll(
        'button, svg, div[class*="send" i], span[class*="send" i], svg[class*="send" i], [title*="发送"], [aria-label*="发送"], [class*="Send" i], [class*="submit" i]'
      );
      for (let btn of candidates) {
        const text = btn.innerText ? btn.innerText.trim() : '';
        const title = btn.getAttribute('title') || '';
        const aria = btn.getAttribute('aria-label') || '';
        const className = typeof btn.className === 'string' ? btn.className.toLowerCase() : '';
        
        if (
          text === '发送' || 
          title.includes('发送') || 
          aria.includes('发送') || 
          className.includes('send') ||
          className.includes('submit') ||
          className.includes('publishredbtn')
        ) {
          sendBtn = btn;
          break;
        }
      }
    }

    // Strategy 2: If candidate not found by class/text, search nearby the input container for icons
    if (!sendBtn && inputEl) {
      const inputWrapper = inputEl.closest('[class*="input" i], [class*="editor" i], [class*="wrapper" i], [class*="area" i]') || inputEl.parentElement.parentElement;
      if (inputWrapper) {
        const icons = inputWrapper.querySelectorAll('svg, button, div[role="button"], span[role="button"]');
        if (icons.length > 0) {
          sendBtn = icons[icons.length - 1]; // The send button is the last icon/button in the bottom-right
        }
      }
    }

    if (sendBtn) {
      const rect = sendBtn.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      
      // Temporarily disable pointer events on our own overlay to allow elementFromPoint to penetrate
      const triggerEl = document.getElementById('fwanbao-float-trigger');
      const panelEl = document.getElementById('fwanbao-panel');
      if (triggerEl) triggerEl.style.pointerEvents = 'none';
      if (panelEl) panelEl.style.pointerEvents = 'none';

      let clickTarget = (x > 0 && y > 0) ? (document.elementFromPoint(x, y) || sendBtn) : sendBtn;

      // Restore pointer events
      if (triggerEl) triggerEl.style.pointerEvents = 'auto';
      if (panelEl) panelEl.style.pointerEvents = 'auto';

      const target = clickTarget || sendBtn;
      try { target.focus && target.focus(); } catch(e){}
      try { target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: x, clientY: y })); } catch(e){}
      try { target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, clientX: x, clientY: y })); } catch(e){}
      try { target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y })); } catch(e){}
      try { if (typeof target.click === 'function') target.click(); } catch(e){}
      
      // Dispatch React props onClick if available
      try {
        const reactPropsKey = Object.keys(target).find(k => k.startsWith('__reactProps$') || k.startsWith('__reactEventHandlers$'));
        if (reactPropsKey && target[reactPropsKey] && typeof target[reactPropsKey].onClick === 'function') {
          target[reactPropsKey].onClick({ preventDefault: () => {}, stopPropagation: () => {} });
        }
      } catch(e) {}

      showToast("🚀 自动发送成功！已完成反制！");
      return;
    }

    // Strategy 3: Dispatch full Keyboard Enter events on input editor
    if (inputEl) {
      inputEl.focus();
      const enterOpts = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
      inputEl.dispatchEvent(new KeyboardEvent('keydown', enterOpts));
      inputEl.dispatchEvent(new KeyboardEvent('keypress', enterOpts));
      inputEl.dispatchEvent(new KeyboardEvent('keyup', enterOpts));
      showToast("🚀 已尝试模拟回车发送！");
      return;
    }

    showToast("⚠️ 未定位到发送按钮，请手动点击发送。");
  }

  // --- Toast Overlay Helper ---
  function showToast(msg) {
    let container = document.getElementById('fwanbao-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'fwanbao-toast-container';
      container.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 100000;
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-family: system-ui, sans-serif;
      `;
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.style.cssText = `
      background: rgba(18, 20, 28, 0.95);
      border: 1px solid rgba(0, 240, 255, 0.4);
      color: #fff;
      padding: 10px 20px;
      border-radius: 20px;
      font-size: 12px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.5);
      text-align: center;
      animation: toast-in 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    `;
    toast.innerText = msg;
    container.appendChild(toast);

    // Toast entry animation style
    if (!document.getElementById('fwanbao-toast-anim')) {
      const animStyle = document.createElement('style');
      animStyle.id = 'fwanbao-toast-anim';
      animStyle.innerHTML = `
        @keyframes toast-in {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `;
      document.head.appendChild(animStyle);
    }

    setTimeout(() => {
      toast.style.transition = 'opacity 0.5s';
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 500);
    }, 2500);
  }

})();
