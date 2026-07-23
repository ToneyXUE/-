/**
 * "反完爆" - 抖音网暴AI文明反制系统
 * Core Application Logic
 */

document.addEventListener('DOMContentLoaded', () => {

  // --- UI Elements ---
  const inputAbuse = document.getElementById('input-abuse');
  const inputCharCounter = document.getElementById('input-char-counter');
  const btnAnalyze = document.getElementById('btn-analyze');
  const btnOpenSettings = document.getElementById('btn-open-settings');
  const btnOpenSettingsBadge = document.getElementById('btn-open-settings-badge');
  const btnCloseSettings = document.getElementById('btn-close-settings');
  const modalSettings = document.getElementById('modal-settings');
  const btnSaveSettings = document.getElementById('btn-save-settings');
  const btnResetSettings = document.getElementById('btn-reset-settings');
  
  // Settings Form Inputs
  const inputApiKey = document.getElementById('input-api-key');
  const inputApiEndpoint = document.getElementById('input-api-endpoint');
  const selectModel = document.getElementById('select-model');
  const inputCustomPrompt = document.getElementById('input-custom-prompt');

  // Assistant UI Elements
  const btnShowAssistantGuide = document.getElementById('btn-show-assistant-guide');
  const modalAssistant = document.getElementById('modal-assistant');
  const btnCloseAssistant = document.getElementById('btn-close-assistant');
  const btnCloseAssistantFooter = document.getElementById('btn-close-assistant-footer');
  const btnCopyUserscript = document.getElementById('btn-copy-userscript');
  
  // Status Elements
  const apiStatusDot = document.getElementById('api-status-dot');
  const apiStatusText = document.getElementById('api-status-text');
  const badgeModeIndicator = document.getElementById('badge-mode-indicator');
  
  // Output Elements
  const ringViolencePercent = document.getElementById('ring-violence-percent');
  const textViolencePercent = document.getElementById('text-violence-percent');
  const textAnalysisVerdict = document.getElementById('text-analysis-verdict');
  const textResponseOutput = document.getElementById('text-response-output');
  const loadingBox = document.getElementById('loading-box');
  const loadingStatusText = document.getElementById('loading-status-text');
  const scannerLine = document.getElementById('scanner-line');
  
  // Tone Tabs
  const toneTabs = document.querySelectorAll('.tone-tab');
  
  // Action Buttons
  const btnCopyResponse = document.getElementById('btn-copy-response');
  const btnExportReport = document.getElementById('btn-export-report');
  
  // Simulator Elements
  const simAbuseText = document.getElementById('sim-abuse-text');
  const simReplyText = document.getElementById('sim-reply-text');
  
  // Toast Element
  const toastNotification = document.getElementById('toast-notification');
  const toastIcon = document.getElementById('toast-icon');
  const toastMessage = document.getElementById('toast-message');

  // --- Constants and Defaults ---
  const DEFAULT_SYSTEM_PROMPT = `你是一个专门应对网络暴力和网络喷子的“高情商、高段位文明回怼大师”。你的名字是“反完爆AI文明反击系统”。

你的任务：分析用户输入的网暴、恶意辱骂或挑衅性言论，并根据指定的“反击风格”生成一条高水平的反击回复。

【核心原则】：
1. 零脏话：绝对不能包含任何脏话、敏感词汇、侮辱性词汇或低俗用语。
2. 不引战、不违规：遵循抖音等平台的社区规范，生成的回复必须 100% 合规，避免被平台封禁或警告。
3. 文明有理：语气看似礼貌、克制、冷静，但逻辑极其犀利，句句目标要害，让对方无话可说，起到消解恶意或逻辑压制的效果。
4. 直击痛点：不要进行无谓的辩解，而是直接解构网络喷子的心理动机（如嫉妒、刷存在感、发泄现实不如意等），或是以高超的情商幽默化解。

【四种反击风格】：
1. 降维打击 (logic)：理性克制，拆解对方发言中的逻辑谬误与偏见。从事实和逻辑层面进行降维打击，语气平静但杀伤力极强。
2. 幽默讽刺 (humor)：使用高度幽默、反讽、自嘲或比喻。用幽默消解怒气，用高级的讽刺让旁观者发笑，让喷子显得愚蠢滑稽。
3. 魔法反弹 (empathy)：采用“心理学透视”或“反向关怀”。比如指出对方“看你发泄出来，现实中应该过得很辛苦吧”，用温柔的语气给对方一记沉重的心理冲击。
4. 官方警告 (official)：用庄重、严肃、带有法律和社区规则审判色彩的语气进行警告。列举对方言论可能违反的平台规则或法律条例。

根据用户指定的风格，生成一条用于直接复制粘贴回复的话术。仅输出生成的回复内容，不要有任何多余的解释。`;

  // --- Application State ---
  let appState = {
    apiKey: localStorage.getItem('qwen_api_key') || '',
    apiEndpoint: localStorage.getItem('qwen_api_endpoint') || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: localStorage.getItem('qwen_model') || 'qwen-plus',
    systemPrompt: localStorage.getItem('qwen_system_prompt') || DEFAULT_SYSTEM_PROMPT,
    activeTone: 'logic', // 'logic' | 'humor' | 'empathy' | 'official'
    currentInputText: '',
    violenceLevel: 0,
    // Response Cache for the currently analyzed text
    currentGenerations: {
      logic: '',
      humor: '',
      empathy: '',
      official: '',
      report: ''
    }
  };

  // --- Mock Database for Quick Presets ---
  const MOCK_DATA = {
    preset1: {
      text: "长这么丑还出来直播，真是辣眼睛，赶紧下播吧。",
      violence: 85,
      verdict: "包含【人身攻击/外貌羞辱】言论，恶意程度：高",
      responses: {
        logic: "长相是由基因决定的生理学特征，并不决定直播内容的质量。如果你对视觉美感要求这么苛刻，建议去美术馆参观，而不是在别人的直播间里寻求廉价的存在感。",
        humor: "我的长相属于大自然的多样性，而你的发言正好证明了互联网的包容性。既然觉得辣眼睛，可别勉强自己看，买瓶眼药水洗洗对大家都好。",
        empathy: "看得出来你对美感很有追求，生活里应该也挺讲究的吧。不过用贬低别人的长相来掩盖自己无聊的时光，并不会让自己变得更好看。祝你今天能遇到让你开心的事情。",
        official: "根据《网络信息内容生态治理规定》第六条，网络信息内容生产者不得制作、复制、发布含有侮辱、诽谤他人，侵害他人合法权益的内容。您的言论已涉嫌外貌羞辱与恶意挑衅，本账号已截图取证，并将进行侵权举报。请规范个人言行。",
        report: "举报对象发表侮辱性外貌攻击言论（“长这么丑还出来直播，真是辣眼睛...”），属于典型的网络暴力与人身攻击行为，破坏了清朗健康的创作氛围。请平台核实并对该账号实施限制或禁言处罚。"
      }
    },
    preset2: {
      text: "笑死了，这技术也配做教学？误人子弟的骗子。",
      violence: 65,
      verdict: "包含【贬低抹黑/恶意否定】言论，恶意程度：中等",
      responses: {
        logic: "如果你发现教学中存在任何技术性错误，非常欢迎你指出具体的时间点和逻辑漏洞，我们可以共同探讨。但如果只是泛泛地使用贬义词进行人身攻击，除了暴露你缺乏建设性表达能力之外，对任何人都没有帮助。",
        humor: "我的技术确实还有提升空间，不过看你笑得这么开心，也算是为社会娱乐事业做贡献了。既然我的技术是“骗子”级别，那欢迎你发个教学视频，让我们大家瞻仰一下大师的风范？",
        empathy: "看得出你对这门技术要求极高，平时可能也是个完美主义者，活得挺累的吧。如果你能大度地分享出你更专业的方法，那才是真正帮到了大家，而不是只留下一句情绪化的冷嘲热讽。",
        official: "根据抖音平台社区自律公约，严禁在评论区进行恶意贬低、诽谤或误导大众舆论的行为。您的发言缺乏客观事实依据，并伴有“骗子”等定性词汇，已对创作者声誉造成侵害。本账号已完成取证，并将向平台提交恶意诽谤举报。请自重。",
        report: "举报对象发表无事实依据的诽谤与人身攻击言论，称博主为“骗子”并攻击其教学为“误人子弟”。根据《抖音社区自律公约》，此类恶意扣帽子、中伤他人的行为属于平台严厉打击的侵权行为。请平台对此账号进行删评和限制警告。"
      }
    },
    preset3: {
      text: "你家主子做这烂事，你这洗地狗还在那叫呢？",
      violence: 90,
      verdict: "包含【极端低俗辱骂/恶意标签化】言论，恶意程度：高",
      responses: {
        logic: "在讨论公共事件时，将持不同观点的理智网民标签化为“狗”，并用“主子”这种陈旧的话术来否定他人独立思考的权利，本身就是逻辑溃败后的情绪发泄。建议先理清事实，再来谈论客观是非。",
        humor: "看来你的想象力很丰富，瞬间就帮我找到了主人。不过我今天刚好不负责“洗地”，我只是在用人类的语言和你探讨问题，不知道你听不听得懂？",
        empathy: "隔着屏幕都能感受到你的愤怒，现实中一定很不容易吧。如果发这句恶评能让你今天好过一点，那我也算日行一善了，祝你生活顺心。",
        official: "您的发言使用了“狗”、“叫”等侮辱性词汇，严重违反了抖音平台关于文明评论、禁止低俗辱骂的社区规范。本账号已对本条侵权评论进行截图留存，并已开启抖音“一键防暴/防骚扰”功能，请您规范用语，避免账号因多次违规被系统封禁。",
        report: "该用户在评论区使用极度侮辱性词汇（“狗”、“叫”）对其他用户进行人身攻击与恶意标签化，制造群体对立，严重违反了抖音平台倡导的清朗网络空间规则。请平台介入，清理此挑衅辱骂言论并对违规账号进行处理。"
      }
    },
    preset4: {
      text: "多管闲事，有这闲工夫不如去给你全家哭丧。",
      violence: 95,
      verdict: "包含【恶毒人身攻击/死亡诅咒】言论，恶意程度：极高",
      responses: {
        logic: "公共话题的探讨是每个网络用户的权利，理性的干预有助于消除戾气。而你因为无法在观点上胜出，便转向对他人家人进行恶毒的诅咒，这不仅无法掩盖你的心虚，反而确立了你道德底线的缺失。",
        humor: "真是劳您操心了，我家里人健康得很。倒是以你这种张口就诅咒别人全家的脾气，平时出门没少被生活教育吧？有空多积点口德，比什么都强。",
        empathy: "对陌生人能说出这么恶毒的诅咒，你现实中一定经历过什么极其痛苦的事情吧。虽然不知道你经历了什么，但希望你心里那份伤痛能早日平复，别再把毒素泼向无辜的人了。",
        official: "您的发言涉及对他人家庭成员的恶毒人身攻击与死亡诅咒，严重触犯了《网络安全法》以及抖音社区公约中关于严禁发表仇恨、恶意诅咒、网络暴力的明确规定。本账号已向抖音客服及安全中心发起申诉，并对言论进行存证，视情况向司法机关报案。请知悉。",
        report: "该违规用户发表针对他人家庭成员的恶毒死亡诅咒（“去给你全家哭丧”），属于性质极其恶劣的网络暴力和人身攻击行为。此举严重伤害他人感情，违反国家网络安全监管要求及抖音平台底线规则。要求平台立即永久封禁该账号，或做出限制评论的顶格处罚。"
      }
    }
  };

  // --- Initial Setup ---
  initApp();

  function initApp() {
    lucide.createIcons();
    updateApiStatusUI();
    setupEventListeners();
  }

  // Update Top Right Status badges
  function updateApiStatusUI() {
    if (appState.apiKey) {
      apiStatusDot.className = "badge-dot";
      apiStatusDot.style.background = "var(--color-safe)";
      apiStatusDot.style.boxShadow = "0 0 8px var(--color-safe)";
      apiStatusText.innerText = "API 已连接";
      badgeModeIndicator.innerText = "千问大模型模式";
      badgeModeIndicator.style.background = "rgba(138, 43, 226, 0.15)";
      badgeModeIndicator.style.border = "1px solid rgba(138, 43, 226, 0.3)";
      badgeModeIndicator.style.color = "#d19eff";
    } else {
      apiStatusDot.className = "badge-dot";
      apiStatusDot.style.background = "var(--color-danger)";
      apiStatusDot.style.boxShadow = "0 0 8px var(--color-danger)";
      apiStatusText.innerText = "未连接 API";
      badgeModeIndicator.innerText = "Mock 预览模式";
      badgeModeIndicator.style.background = "rgba(0, 240, 255, 0.08)";
      badgeModeIndicator.style.border = "1px solid rgba(0, 240, 255, 0.2)";
      badgeModeIndicator.style.color = "var(--color-secondary)";
    }
  }

  // --- Event Listeners Setup ---
  function setupEventListeners() {
    // 1. Textarea char count
    inputAbuse.addEventListener('input', () => {
      const length = inputAbuse.value.length;
      inputCharCounter.innerText = `${length}/300`;
    });

    // 2. Settings Modal Toggle
    btnOpenSettings.addEventListener('click', openModal);
    btnOpenSettingsBadge.addEventListener('click', openModal);
    btnCloseSettings.addEventListener('click', closeModal);
    modalSettings.addEventListener('click', (e) => {
      if (e.target === modalSettings) closeModal();
    });

    // 3. Save / Reset Settings
    btnSaveSettings.addEventListener('click', saveSettings);
    btnResetSettings.addEventListener('click', resetSettings);

    // 4. Load Presets
    document.querySelectorAll('.preset-tag').forEach(tag => {
      tag.addEventListener('click', () => {
        const text = tag.innerText.replace(/[“”"']/g, ''); // strip custom quotes
        inputAbuse.value = text;
        inputCharCounter.innerText = `${text.length}/300`;
        showToast("已载入预设言论", "info");
      });
    });

    // 5. Trigger Analysis Button
    btnAnalyze.addEventListener('click', triggerAnalysis);

    // 6. Tone Tab Switcher
    toneTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const tone = tab.getAttribute('data-tone');
        switchToneTab(tone);
      });
    });

    // 7. Copy Action
    btnCopyResponse.addEventListener('click', copyResponseText);

    // 8. Generate / Export Report Action
    btnExportReport.addEventListener('click', triggerExportReport);

    // 9. Assistant Modal Toggle & Copy Script
    btnShowAssistantGuide.addEventListener('click', openAssistantModal);
    btnCloseAssistant.addEventListener('click', closeAssistantModal);
    btnCloseAssistantFooter.addEventListener('click', closeAssistantModal);
    modalAssistant.addEventListener('click', (e) => {
      if (e.target === modalAssistant) closeAssistantModal();
    });
    btnCopyUserscript.addEventListener('click', copyUserscriptCode);
  }

  // --- Modal Logic ---
  function openModal() {
    inputApiKey.value = appState.apiKey;
    inputApiEndpoint.value = appState.apiEndpoint;
    selectModel.value = appState.model;
    inputCustomPrompt.value = appState.systemPrompt;
    
    modalSettings.style.display = 'flex';
    // Small timeout for CSS transition
    setTimeout(() => {
      modalSettings.classList.add('active');
    }, 10);
  }

  function closeModal() {
    modalSettings.classList.remove('active');
    setTimeout(() => {
      modalSettings.style.display = 'none';
    }, 300);
  }

  // --- Assistant Modal Logic ---
  function openAssistantModal() {
    modalAssistant.style.display = 'flex';
    setTimeout(() => {
      modalAssistant.classList.add('active');
    }, 10);
  }

  function closeAssistantModal() {
    modalAssistant.classList.remove('active');
    setTimeout(() => {
      modalAssistant.style.display = 'none';
    }, 300);
  }

  async function copyUserscriptCode() {
    try {
      showToast("正在获取助手脚本...", "info");
      
      let scriptText = '';
      if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
        // Fetch userscript from our local server
        const response = await fetch('/douyin-assistant.user.js');
        if (!response.ok) throw new Error("Failed to load script from server");
        scriptText = await response.text();
      } else {
        throw new Error("Local server required to dynamically generate script");
      }

      // Prefill with the user's current settings if configured
      if (appState.apiKey) {
        scriptText = scriptText.replace("localStorage.getItem('qwen_api_key') || ''", `localStorage.getItem('qwen_api_key') || '${appState.apiKey}'`);
      }
      scriptText = scriptText
        .replace("'https://dashscope.aliyuncs.com/compatible-mode/v1'", `'${appState.apiEndpoint}'`)
        .replace("'qwen-plus'", `'${appState.model}'`);

      await navigator.clipboard.writeText(scriptText);
      showToast("助手脚本已复制！请粘贴导入到油猴中", "check");
      closeAssistantModal();
    } catch (err) {
      console.error(err);
      showToast("获取失败，请通过本地目录直接复制 douyin-assistant.user.js 文件", "x-circle");
    }
  }

  function saveSettings() {
    appState.apiKey = inputApiKey.value.trim();
    appState.apiEndpoint = inputApiEndpoint.value.trim() || 'https://dashscope.aliyuncs.com/compatible-mode/v1';
    appState.model = selectModel.value;
    appState.systemPrompt = inputCustomPrompt.value.trim() || DEFAULT_SYSTEM_PROMPT;

    localStorage.setItem('qwen_api_key', appState.apiKey);
    localStorage.setItem('qwen_api_endpoint', appState.apiEndpoint);
    localStorage.setItem('qwen_model', appState.model);
    localStorage.setItem('qwen_system_prompt', appState.systemPrompt);

    updateApiStatusUI();
    closeModal();
    showToast("系统配置已保存并生效", "check");
  }

  function resetSettings() {
    inputApiKey.value = '';
    inputApiEndpoint.value = 'https://dashscope.aliyuncs.com/compatible-mode/v1';
    selectModel.value = 'qwen-plus';
    inputCustomPrompt.value = DEFAULT_SYSTEM_PROMPT;
    showToast("设置已恢复默认（未保存）", "info");
  }

  // --- Toast Notification Logic ---
  function showToast(message, iconName = 'info') {
    toastMessage.innerText = message;
    
    // Update Toast Icon
    toastIcon.setAttribute('data-lucide', iconName);
    lucide.createIcons();

    toastNotification.classList.add('show');
    
    setTimeout(() => {
      toastNotification.classList.remove('show');
    }, 3000);
  }

  // --- Tab Switcher Logic ---
  function switchToneTab(tone) {
    if (appState.activeTone === tone) return;
    
    toneTabs.forEach(t => t.classList.remove('active'));
    document.getElementById(`tab-${tone}`).classList.add('active');
    appState.activeTone = tone;

    // Update reply text if available in cache
    if (appState.currentGenerations[tone]) {
      const responseText = appState.currentGenerations[tone];
      textResponseOutput.innerText = responseText;
      updateSimulatedDouyin(appState.currentInputText, responseText);
    } else if (appState.currentInputText) {
      // If we have input but no cached reply for this tone, generate it!
      generateResponse(appState.currentInputText, tone);
    }
  }

  // --- Business Logic & AI Call ---
  function triggerAnalysis() {
    const text = inputAbuse.value.trim();
    if (!text) {
      showToast("请输入网暴言论后再进行分析", "alert-circle");
      return;
    }

    appState.currentInputText = text;

    if (!appState.apiKey) {
      showToast("当前为 Mock 演示模式，点击右上角设置可输入您的千问 API Key 开启真实 AI", "info");
    }

    // Clear generation cache
    appState.currentGenerations = {
      logic: '',
      humor: '',
      empathy: '',
      official: '',
      report: ''
    };

    // 1. Analyze violence level and update circle indicator
    const violenceResult = calculateViolenceLevel(text);
    animateViolencePercent(violenceResult.percentage, violenceResult.verdict);

    // 2. Fetch/Generate the counter reply for the ACTIVE tone
    generateResponse(text, appState.activeTone);
  }

  function calculateViolenceLevel(text) {
    let score = 30; // base score for inputting
    
    // Key dictionaries to estimate toxicity offline
    const extremeVulgarKeywords = ["死", "尸", "丧", "妈", "逼", "强奸", "畜生", "孤儿", "下地狱", "全家"];
    const moderateKeywords = ["丑", "胖", "废", "蠢", "脑残", "垃圾", "狗", "滚", "配", "骗子", "假", "洗地"];
    const weakKeywords = ["笑死", "呵呵", "别秀了", "键盘侠", "多管闲事", "喷子"];

    extremeVulgarKeywords.forEach(k => {
      if (text.includes(k)) score += 20;
    });

    moderateKeywords.forEach(k => {
      if (text.includes(k)) score += 10;
    });

    weakKeywords.forEach(k => {
      if (text.includes(k)) score += 5;
    });

    // Clamp score
    const finalPercentage = Math.min(Math.max(score, 10), 99);
    
    let verdict = "轻度敏感言论";
    if (finalPercentage >= 85) {
      verdict = "极端恶毒/网络暴力";
    } else if (finalPercentage >= 60) {
      verdict = "高浓度人身攻击";
    } else if (finalPercentage >= 40) {
      verdict = "伴随恶意挑衅与贬低";
    }

    return {
      percentage: finalPercentage,
      verdict: verdict
    };
  }

  function animateViolencePercent(targetPercent, verdict) {
    appState.violenceLevel = targetPercent;
    textAnalysisVerdict.innerText = verdict;

    // Animate percentage circle SVG dashoffset
    // Perimeter = 2 * PI * r = 2 * 3.14159 * 27 = 169.64
    const perimeter = 169.64;
    
    // Choose color base on violence level
    let strokeColor = "var(--color-safe)";
    if (targetPercent >= 80) {
      strokeColor = "var(--color-danger)";
    } else if (targetPercent >= 50) {
      strokeColor = "var(--color-warning)";
    }

    ringViolencePercent.style.stroke = strokeColor;
    
    let currentVal = 0;
    const interval = setInterval(() => {
      if (currentVal >= targetPercent) {
        clearInterval(interval);
      } else {
        currentVal++;
        textViolencePercent.innerText = `${currentVal}%`;
        const offset = perimeter - (currentVal / 100) * perimeter;
        ringViolencePercent.style.strokeDashoffset = offset;
      }
    }, 15);
  }

  // Master Response Dispatcher (API vs. Mock)
  async function generateResponse(text, tone) {
    // Show Loading
    textResponseOutput.style.display = 'none';
    loadingBox.style.display = 'flex';
    scannerLine.style.opacity = '1';
    
    // Update loader message
    let statusMsg = "正在剖析言论结构...";
    if (tone === 'logic') statusMsg = "正在生成逻辑降维反击话术...";
    if (tone === 'humor') statusMsg = "正在雕琢高情商幽默反讽语汇...";
    if (tone === 'empathy') statusMsg = "正在构思反向关怀心理暴击...";
    if (tone === 'official') statusMsg = "正在编写社区合规与法务警告...";
    loadingStatusText.innerText = statusMsg;

    let resultText = '';

    try {
      if (appState.apiKey) {
        // Run API mode
        resultText = await callQwenAPI(text, tone);
      } else {
        // Run Mock Mode with local DB + smart fallback
        resultText = await simulateMockResponse(text, tone);
      }
    } catch (err) {
      console.error(err);
      showToast("API 调用失败，已切换至 Mock 模式", "alert-triangle");
      resultText = await simulateMockResponse(text, tone);
    } finally {
      // Hide Loading
      loadingBox.style.display = 'none';
      textResponseOutput.style.display = 'block';
      scannerLine.style.opacity = '0';
    }

    // Cache the result
    appState.currentGenerations[tone] = resultText;
    
    // Update Output display
    textResponseOutput.innerText = resultText;
    
    // Update simulated Douyin Phone View
    updateSimulatedDouyin(text, resultText);
  }

  // Call the official DashScope OpenAI Compatible Endpoint
  async function callQwenAPI(text, tone) {
    const apiEndpoint = appState.apiEndpoint || 'https://dashscope.aliyuncs.com/compatible-mode/v1';
    
    // Get tone prompt
    let systemInstruction = appState.systemPrompt;
    let userPrompt = '';

    if (tone === 'logic') {
      userPrompt = `请对以下恶评进行“降维打击”风格的文明反击。恶评：“${text}”`;
    } else if (tone === 'humor') {
      userPrompt = `请对以下恶评进行“幽默讽刺”风格的文明反击。恶评：“${text}”`;
    } else if (tone === 'empathy') {
      userPrompt = `请对以下恶评进行“魔法反弹/反向心理透视”风格的文明反击。恶评：“${text}”`;
    } else if (tone === 'official') {
      userPrompt = `请对以下恶评进行“官方庄重警告/社区公约合规警告”风格的文明反击。恶评：“${text}”`;
    } else if (tone === 'report') {
      userPrompt = `请针对以下网暴言论生成一份交给抖音客服的侵权与人身攻击举报信模版。网暴言论：“${text}”`;
    }

    // Attempt direct API call.
    // Note: If this fails due to CORS, we output a clear debug warning and fallback to Local Mock.
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${appState.apiKey}`
    };

    const requestBody = {
      model: appState.model,
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7
    };

    // We first attempt calling the local proxy server, if the app is run through our Node proxy.
    // If loaded via file:// protocol, we attempt direct call to DashScope.
    let targetUrl = apiEndpoint;
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      // Local node proxy handles CORS and guards keys
      targetUrl = '/api/qwen';
      // Adjust structure for proxy body
      const proxyBody = {
        apiKey: appState.apiKey,
        apiEndpoint: appState.apiEndpoint,
        model: appState.model,
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: userPrompt }
        ]
      };
      
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(proxyBody)
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Proxy error: ${response.status} - ${errText}`);
      }

      const data = await response.json();
      return data.choices[0].message.content.trim();
    } else {
      // Direct call fallback (may trigger CORS block depending on DashScope backend settings)
      const directUrl = `${apiEndpoint.replace(/\/$/, '')}/chat/completions`;
      const response = await fetch(directUrl, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        if (response.status === 401) {
          showToast("API Key 无效，请检查设置", "alert-circle");
        }
        throw new Error(`API returned error code: ${response.status}`);
      }

      const data = await response.json();
      return data.choices[0].message.content.trim();
    }
  }

  // Offline Simulation / Mock generation
  function simulateMockResponse(text, tone) {
    return new Promise((resolve) => {
      // Artificially delay for realistic user experience (800ms)
      setTimeout(() => {
        // 1. Try to find matched preloaded presets first
        for (const key in MOCK_DATA) {
          const preset = MOCK_DATA[key];
          // Simple similarity match (if input is identical or contains a large portion of the preset)
          if (text.includes(preset.text.substring(0, 10)) || preset.text.includes(text.substring(0, 10))) {
            resolve(preset.responses[tone]);
            return;
          }
        }

        // 2. Dynamic generation based on simple keywords if not matching preset
        let reply = '';
        
        // Intelligent checks
        if (text.includes("丑") || text.includes("长相") || text.includes("脸") || text.includes("胖")) {
          if (tone === 'logic') {
            reply = "长相是天生的生理特征，与独立人格及工作能力毫无关联。用外貌作为攻击手段，正好证明了你在思维和专业探讨上面已经无话可说。";
          } else if (tone === 'humor') {
            reply = "大自然造就了多样性，而我的存在正好增加了屏幕前色彩的多样化。既然觉得伤眼睛，建议划走去看眼药水广告，别太为难自己了。";
          } else if (tone === 'empathy') {
            reply = "看来你平时很在意自己的外在形象，甚至因此产生了一些身材或容貌上的焦虑，所以才投射到别人身上。别太紧绷，人活得轻松自在最重要。";
          } else if (tone === 'official') {
            reply = "您的评论涉及对外貌的长相羞辱，已违反抖音文明用语社区守则。本账号已截图并保留相应证据，请自重并停止发表侮辱性评论。";
          }
        } else if (text.includes("骗") || text.includes("技术") || text.includes("差") || text.includes("误人子弟")) {
          if (tone === 'logic') {
            reply = "如果您认为技术存在偏差，请明确指出错误发生的具体位置与正确论据。情绪化的粗暴定性除了宣泄个人情绪，毫无学术和技术探讨的价值。";
          } else if (tone === 'humor') {
            reply = "感谢您的严格督导，看来我得去报个“喷子防弹工程班”深造一下了。等我出师了，一定第一时间请您来做我的专业技术顾问。";
          } else if (tone === 'empathy') {
            reply = "看得出来您在相关领域也有研究，也许是个技术精英。如果能大方地留下您更专业的方法，那大家都会感谢您的分享，而不是只看到一句刺耳的指责。";
          } else if (tone === 'official') {
            reply = "您的发言在无事实佐证的情况下，使用“骗子”、“误人子弟”等定性贬低词汇损害账号声誉，涉嫌名誉侵权。本账号将依法进行举报，请规范自身言行。";
          }
        } else if (text.includes("死") || text.includes("滚") || text.includes("垃圾") || text.includes("狗")) {
          if (tone === 'logic') {
            reply = "把极端的词汇挂在嘴边，既不会拔高你自己的地位，也无法击垮对方的心态。它只能是一面镜子，清晰地照出你当下的失控与浮躁。建议静下心来。";
          } else if (tone === 'humor') {
            reply = "不好意思，我的生活里只有美好事物和可爱宠物，像这种含有极端情绪的垃圾词汇，并不在我的收件箱范围内。要不您自己原路打包带回？";
          } else if (tone === 'empathy') {
            reply = "能说出这么恶毒且极端的话，可以想象你在现实中一定是遭遇了什么非常不顺心甚至受伤的事情，才让你积攒了这么深的怨气。如果发泄出来能让你稍微舒服点，那请便吧，祝你早日遇到温暖的事。";
          } else if (tone === 'official') {
            reply = "此条言论包含极其恶毒的诅咒与人身攻击，涉嫌违反《网络安全法》以及抖音平台“禁止发表人身威胁”的相关规定。本账号已将此条记录留底，并已开启高级防护措施，请谨言慎行。";
          }
        } else {
          // Absolute generic fallback
          if (tone === 'logic') {
            reply = "人与人之间的交流应当建立在相互理性的基础上。一味通过贬低他人来凸显自己，往往只能暴露出自身论据的贫瘠与立论的空洞。请冷静沟通。";
          } else if (tone === 'humor') {
            reply = "感谢您对我的特意关注，不过您的这份‘热情’我可能有点承受不起。既然我们频道不同，不如各回各家，给彼此省点宝贵的电量。";
          } else if (tone === 'empathy') {
            reply = "看得出来您心里有很多情绪想要宣泄。虽然不知道您经历了什么，但希望您能在这个世界上找到更温暖的方式与人沟通，祝一切顺利。";
          } else if (tone === 'official') {
            reply = "您的发言存在严重的挑衅和引战性质，不符合抖音社区和谐社交规范。本账号将对此类信息进行清扫拉黑，希望您维护绿色网络生态。";
          }
        }

        resolve(reply);
      }, 800);
    });
  }

  // --- Douyin Simulator Interaction Sync ---
  function updateSimulatedDouyin(abuseText, replyText) {
    simAbuseText.innerText = abuseText;
    simReplyText.innerText = replyText;
  }

  // --- Copy Clipboard Logic ---
  function copyResponseText() {
    const textToCopy = textResponseOutput.innerText;
    if (textToCopy.startsWith("在左侧粘贴言论") || textToCopy === "") {
      showToast("无可复制的话术内容", "alert-circle");
      return;
    }

    navigator.clipboard.writeText(textToCopy).then(() => {
      showToast("话术已成功复制到剪贴板！", "check");
    }).catch(err => {
      console.error('Could not copy text: ', err);
      // Fallback for older browsers or insecure contexts
      const textarea = document.createElement("textarea");
      textarea.value = textToCopy;
      textarea.style.position = "fixed";  // Avoid scrolling to bottom
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      try {
        document.execCommand('copy');
        showToast("话术已成功复制到剪贴板！", "check");
      } catch (err) {
        showToast("复制失败，请手动选定文本复制", "x-circle");
      }
      document.body.removeChild(textarea);
    });
  }

  // --- Report Template Generation & Export ---
  async function triggerExportReport() {
    const text = appState.currentInputText;
    if (!text) {
      showToast("请先在左侧录入并分析言论", "alert-circle");
      return;
    }

    // If report is already cached, just copy it and display a message
    if (appState.currentGenerations.report) {
      copyReport(appState.currentGenerations.report);
      return;
    }

    // If not cached, trigger loading inside output card to generate it
    textResponseOutput.style.display = 'none';
    loadingBox.style.display = 'flex';
    loadingStatusText.innerText = "正在依托安全条例生成抖音专用举报话术...";

    try {
      let reportTemplate = '';
      if (appState.apiKey) {
        reportTemplate = await callQwenAPI(text, 'report');
      } else {
        // Simulate mock report from preset or generate a smart custom template
        reportTemplate = getMockReport(text);
      }
      
      appState.currentGenerations.report = reportTemplate;
      copyReport(reportTemplate);
      
      // Update output to show the generated report template as well
      textResponseOutput.innerText = reportTemplate;

    } catch (err) {
      console.error(err);
      const fallbackReport = getMockReport(text);
      appState.currentGenerations.report = fallbackReport;
      copyReport(fallbackReport);
      textResponseOutput.innerText = fallbackReport;
    } finally {
      loadingBox.style.display = 'none';
      textResponseOutput.style.display = 'block';
    }
  }

  function getMockReport(text) {
    // Check preset
    for (const key in MOCK_DATA) {
      const preset = MOCK_DATA[key];
      if (text.includes(preset.text.substring(0, 10)) || preset.text.includes(text.substring(0, 10))) {
        return preset.responses.report;
      }
    }
    
    // Generic report template
    return `【抖音平台举报模版】
举报事由：涉嫌人身攻击与恶意网暴。
违规证据：该用户在视频评论区/私信中发表违规言论（“${text}”）。
详细描述：此发言包含严重的恶意人身攻击与社会道德挑衅，违反了抖音关于“网络欺凌、人身羞辱与不友善言论”的社区规范，极度破坏健康互动的平台氛围。请求抖音平台核查并予以清理评论及禁言/封号处罚。`;
  }

  function copyReport(reportText) {
    navigator.clipboard.writeText(reportText).then(() => {
      showToast("举报投诉模板已生成并复制到剪贴板！", "check");
    }).catch(() => {
      showToast("举报投诉模板已生成！请手动选择文本进行复制。", "info");
    });
  }
});
