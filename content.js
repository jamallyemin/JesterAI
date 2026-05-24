const languageMap = { 'az': 'Azerbaijani', 'en': 'English', 'ru': 'Russian', 'tr': 'Turkish' };

const uiTranslations = {
    az: { title: "GİRİŞ QADAĞANDIR", threat: "TƏHLÜKƏ SƏVİYYƏSİ", analysis: "TƏHLÜKƏ ANALİZİ:", button: "TƏHLÜKƏSİZ YERƏ QAYIT", holding: "SAXLAYIN...", ignore: "SAXLAYARAQ KEÇİN" },
    en: { title: "ACCESS DENIED",     threat: "THREAT LEVEL",       analysis: "THREAT ANALYSIS:",  button: "RETURN TO SAFETY",             holding: "HOLDING...",      ignore: "HOLD TO IGNORE" },
    ru: { title: "ДОСТУП ЗАПРЕЩЕН",   threat: "УРОВЕНЬ УГРОЗЫ",     analysis: "АНАЛИЗ УГРОЗЫ:",    button: "ВЕРНУТЬСЯ В БЕЗОПАСНОСТЬ",     holding: "УДЕРЖИВАЙТЕ...", ignore: "УДЕРЖИВАТЬ ДЛЯ ПРОПУСКА" },
    tr: { title: "ERİŞİM ENGELLENDİ", threat: "TEHDİT SEVİYESİ",    analysis: "TEHDİT ANALİZİ:",   button: "GÜVENLİĞE GERİ DÖN",          holding: "BEKLENIYOR...",  ignore: "TUTARAK GEÇ" }
};

let tl = null;
let targetLang = null;
let jesterSensitivity = 'medium';
let userApiKey = null;
let cachedTabId = null;

const sensitivityConfig = {
    low:    { blockRating: 7, suspiciousLoginBlock: false },
    medium: { blockRating: 4, suspiciousLoginBlock: true },
    high:   { blockRating: 3, suspiciousLoginBlock: true }
};

const dangerousPatterns = [
    /payp[a@]l/i,
    /g[o0]{2}gle/i,
    /faceb[o0]{2}k/i,
    /l[o0]g[-_]?in/i,
    /verif(y|ication)/i,
    /secure[-_]?update/i,
    /free[-_]?gift/i,
    /bit\.ly/i,
    /t\.co/i,
    /xn--/i
];

const checkRegex = (url) => dangerousPatterns.some(p => p.test(url));

const builtInWhiteList = [
    "google.com", "youtube.com", "github.com", "linkedin.com",
    "stackoverflow.com", "instagram.com", "facebook.com", "netflix.com",
    "wikipedia.org", "wikimedia.org", "reddit.com", "twitter.com",
    "x.com", "microsoft.com", "apple.com", "amazon.com", "paypal.com",
    "cloudflare.com", "mozilla.org", "holbertonschool.com", "holberton.com",
    "discord.com", "twitch.tv", "spotify.com", "openai.com", "anthropic.com",
    "notion.so", "figma.com", "medium.com", "substack.com", "wordpress.com",
    "gitlab.com", "bitbucket.org", "npmjs.com", "pypi.org"
];

const matchesDomain = (host, domain) => host === domain || host.endsWith("." + domain);

function blockSite(reason, rating) {
    const host = (window.location.hostname || "Local File").replace(/^www\./, "");
    window.stop();

    const threatPct = Math.round((rating / 10) * 100);
    const blockedUrl = window.location.href.length > 60
        ? window.location.href.slice(0, 60) + "…"
        : window.location.href;

    const overlay = document.createElement("div");
    overlay.id = "jester-overlay";
    overlay.style.cssText = `
        position: fixed; top: 0; left: 0;
        width: 100vw; height: 100vh;
        background: #000;
        z-index: 2147483647;
        display: flex; align-items: center; justify-content: center;
        font-family: 'Share Tech Mono', 'Courier New', monospace;
        overflow-y: auto; overflow-x: hidden;
    `;

    overlay.innerHTML = `
        <style>
            @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Share+Tech+Mono&display=swap');
            #jester-overlay * { box-sizing: border-box; margin: 0; padding: 0; }
            #jester-grid-bg {
                position: absolute; inset: 0;
                background-image:
                    linear-gradient(rgba(255,50,50,0.04) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(255,50,50,0.04) 1px, transparent 1px);
                background-size: 48px 48px;
                animation: jgridpulse 4s ease-in-out infinite;
            }
            @keyframes jgridpulse { 0%,100%{opacity:.4} 50%{opacity:1} }
            #jester-vignette {
                position: absolute; inset: 0;
                background: radial-gradient(ellipse at center, transparent 25%, rgba(0,0,0,0.88) 100%);
            }
            #jester-scanline {
                position: absolute; top: 0; left: 0;
                width: 100%; height: 3px;
                background: linear-gradient(90deg, transparent, rgba(255,50,50,0.5), transparent);
                animation: jscan 3s linear infinite;
                pointer-events: none;
            }
            @keyframes jscan { 0%{top:-3px} 100%{top:100%} }
            #jester-wrap {
                position: relative; z-index: 10;
                width: min(600px, 88vw);
                margin: auto;
                padding: 48px 0;
                font-family: 'Share Tech Mono', 'Courier New', monospace;
            }
            .j-fadein { opacity: 0; animation: jfadein 0.4s forwards; }
            @keyframes jfadein { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
            .j-top-bar { display:flex; align-items:center; gap:12px; margin-bottom:36px; animation-delay:0.05s; }
            .j-top-line { flex:1; height:1px; background:rgba(255,50,50,0.25); }
            .j-top-label { font-size:9px; letter-spacing:4px; color:rgba(255,80,80,0.5); white-space:nowrap; }
            .j-badge { display:inline-flex; align-items:center; gap:10px; border:1px solid rgba(255,50,50,0.35); padding:6px 16px; margin-bottom:28px; animation-delay:0.1s; }
            .j-dot { width:7px; height:7px; background:#ff3232; border-radius:50%; animation:jblink 1s ease-in-out infinite; }
            @keyframes jblink { 0%,100%{opacity:1} 50%{opacity:0.15} }
            .j-badge-text { font-size:9px; letter-spacing:3px; color:#ff6060; }
            .j-title { font-family:'Orbitron','Share Tech Mono',monospace; font-size:clamp(36px,7vw,56px); font-weight:900; letter-spacing:2px; line-height:0.95; color:#fff; margin-bottom:10px; animation-delay:0.15s; }
            .j-title em { color:#ff3232; font-style:normal; display:block; }
            .j-sub { font-size:9px; letter-spacing:4px; color:rgba(255,255,255,0.25); margin-bottom:36px; animation-delay:0.18s; }
            .j-divider { height:1px; background:linear-gradient(90deg,#ff3232,rgba(255,50,50,0.05)); margin-bottom:32px; animation-delay:0.2s; }
            .j-rating-row { display:flex; align-items:center; gap:16px; margin-bottom:28px; animation-delay:0.25s; }
            .j-rating-label { font-size:9px; letter-spacing:3px; color:rgba(255,255,255,0.35); white-space:nowrap; }
            .j-rating-bar { flex:1; height:3px; background:rgba(255,255,255,0.07); overflow:hidden; }
            .j-rating-fill { height:100%; width:0; background:linear-gradient(90deg,#ff8080,#ff3232); animation:jfill 1s 0.6s ease-out forwards; }
            @keyframes jfill { to { width: ${threatPct}%; } }
            .j-rating-val { font-family:'Orbitron',monospace; font-size:18px; font-weight:700; color:#ff3232; white-space:nowrap; }
            .j-reason { border-left:2px solid #ff3232; padding:14px 18px; background:rgba(255,50,50,0.05); margin-bottom:28px; animation-delay:0.3s; }
            .j-reason-label { font-size:8px; letter-spacing:3px; color:rgba(255,80,80,0.45); margin-bottom:8px; }
            .j-reason-text { font-size:13px; color:rgba(255,255,255,0.65); line-height:1.7; }
            .j-url-row { display:flex; align-items:center; gap:12px; margin-bottom:36px; animation-delay:0.35s; }
            .j-url-label { font-size:9px; color:rgba(255,70,70,0.6); letter-spacing:1px; white-space:nowrap; }
            .j-url-val { font-size:11px; color:rgba(255,255,255,0.25); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
            .j-btns { display:grid; grid-template-columns:1fr 1fr; gap:12px; animation-delay:0.4s; }
            #jester-back-btn {
                background:#ff3232; border:none; color:#000;
                font-family:'Orbitron','Share Tech Mono',monospace;
                font-size:10px; font-weight:700; letter-spacing:2px;
                padding:16px 20px; cursor:pointer;
                clip-path:polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%);
                transition:background 0.15s,transform 0.1s;
            }
            #jester-back-btn:hover { background:#ff5555; transform:translateY(-1px); }
            #jester-back-btn:active { transform:translateY(0); }
            #jester-ignore-btn {
                background:transparent;
                border:1px solid rgba(255,255,255,0.12);
                color:rgba(255,255,255,0.35);
                font-family:'Share Tech Mono','Courier New',monospace;
                font-size:10px; letter-spacing:2px;
                padding:16px 20px; cursor:pointer;
                transition:border-color 0.15s,color 0.15s;
                position:relative; overflow:hidden;
            }
            #jester-ignore-btn:hover { border-color:rgba(255,255,255,0.25); color:rgba(255,255,255,0.55); }
            #jester-hold-fill {
                position:absolute; left:0; top:0;
                height:100%; width:0;
                background:rgba(255,255,255,0.07);
                transition:none;
            }
            .j-footer { display:flex; justify-content:space-between; margin-top:20px; animation-delay:0.5s; }
            .j-footer span { font-size:8px; letter-spacing:2px; color:rgba(255,255,255,0.12); }
        </style>

        <div id="jester-grid-bg"></div>
        <div id="jester-vignette"></div>
        <div id="jester-scanline"></div>

        <div id="jester-wrap">
            <div class="j-top-bar j-fadein">
                <div class="j-top-line"></div>
                <div class="j-top-label">JESTER AI // THREAT INTERCEPTED</div>
                <div class="j-top-line"></div>
            </div>

            <div class="j-badge j-fadein">
                <div class="j-dot"></div>
                <span class="j-badge-text">${tl.threat.toUpperCase()}</span>
            </div>

            <h1 class="j-title j-fadein">
                <em>${tl.title.split(' ')[0]}</em>
                ${tl.title.split(' ').slice(1).join(' ')}
            </h1>
            <div class="j-sub j-fadein">${tl.subtitle || 'THIS PAGE HAS BEEN BLOCKED FOR YOUR PROTECTION'}</div>

            <div class="j-divider j-fadein"></div>

            <div class="j-rating-row j-fadein">
                <div class="j-rating-label">${tl.threat.toUpperCase()}</div>
                <div class="j-rating-bar"><div class="j-rating-fill"></div></div>
                <div class="j-rating-val">${rating} / 10</div>
            </div>

            <div class="j-reason j-fadein">
                <div class="j-reason-label">${tl.analysis.toUpperCase()}</div>
                <div class="j-reason-text">${reason}</div>
            </div>

            <div class="j-url-row j-fadein">
                <div class="j-url-label">⚠ BLOCKED</div>
                <div class="j-url-val">${blockedUrl}</div>
            </div>

            <div class="j-btns j-fadein">
                <button id="jester-back-btn">← ${tl.button.toUpperCase()}</button>
                <button id="jester-ignore-btn">
                    <div id="jester-hold-fill"></div>
                    ${tl.ignore.toUpperCase()}
                </button>
            </div>

            <div class="j-footer j-fadein">
                <span>OPENPHISH + GEMINI 2.5 FLASH</span>
                <span>JESTER AI v1.2</span>
            </div>
        </div>
    `;

    (document.body || document.documentElement).appendChild(overlay);

    document.getElementById("jester-back-btn").onclick = () => window.history.back();

    const ignoreBtn = document.getElementById("jester-ignore-btn");
    const holdFill  = document.getElementById("jester-hold-fill");
    let holdTimer, isHolding = false;

    ignoreBtn.onmousedown = () => {
        isHolding = true;
        holdFill.style.transition = "width 2s linear";
        holdFill.style.width = "100%";
        holdTimer = setTimeout(() => {
            if (isHolding) {
                chrome.storage.local.get({ userWhitelist: [] }, (res) => {
                    const newList = Array.from(new Set([...res.userWhitelist, host]));
                    chrome.storage.local.set({ userWhitelist: newList }, () => location.reload());
                });
            }
        }, 2000);
    };

    ignoreBtn.onmouseup = ignoreBtn.onmouseleave = () => {
        clearTimeout(holdTimer);
        isHolding = false;
        holdFill.style.transition = "width 0.2s";
        holdFill.style.width = "0";
    };
}

function getTabId() {
    return new Promise((resolve) => {
        if (cachedTabId !== null) { resolve(cachedTabId); return; }
        chrome.runtime.sendMessage({ action: "getTabId" }, (res) => {
            cachedTabId = res?.tabId ?? null;
            resolve(cachedTabId);
        });
    });
}

async function checkWayback(hostname) {
    try {
        const cdxUrl = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(hostname)}&output=json&limit=1&fl=timestamp&from=19960101&fastLatest=true`;
        const earliest = await fetch(cdxUrl).then(r => r.json());

        const countRes = await fetch(
            `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(hostname)}/*&output=json&limit=0&matchType=domain`
        ).then(r => r.text());

        const count = parseInt(countRes.trim()) || 0;

        if (!earliest || earliest.length < 2) {
            return { status: 'never', hostname };
        }

        const raw = earliest[1][0];
        const year   = raw.slice(0, 4);
        const month  = raw.slice(4, 6);
        const day    = raw.slice(6, 8);
        const firstSeen = `${year}-${month}-${day}`;
        const firstDate = new Date(`${year}-${month}-${day}`);
        const daysOld = Math.floor((Date.now() - firstDate.getTime()) / 86400000);

        if (daysOld < 60) {
            return { status: 'new', days: daysOld, hostname };
        }

        return { status: 'ok', firstSeen, count, hostname };
    } catch (_) {
        return null;
    }
}

// ── Brand detection: only check title, headings, and form labels ──
// NOT the full page body — avoids false positives on Wikipedia, blogs, etc.
function detectBrandInContext() {
    const brandHints = ["google", "paypal", "facebook", "microsoft"];
    const brandDomainMap = {
        google: "google.com", paypal: "paypal.com",
        facebook: "facebook.com", microsoft: "microsoft.com"
    };

    const searchScope = [
        document.title || "",
        ...Array.from(document.querySelectorAll('h1, h2, h3, label, .login, #login, form, [class*="login"], [id*="login"], [class*="signin"], [id*="signin"]'))
            .map(el => el.innerText || el.textContent || "")
    ].join(" ").toLowerCase();

    const detectedBrand = brandHints.find(b => searchScope.includes(b));
    if (!detectedBrand) return { detectedBrand: null, domainMismatch: false };

    const hostname = window.location.hostname.toLowerCase();
    const expectedDomain = brandDomainMap[detectedBrand];
    const domainMismatch = !matchesDomain(hostname, expectedDomain);

    return { detectedBrand, domainMismatch };
}

chrome.storage.local.get({
    userWhitelist: [],
    isJesterActivated: true,
    gemini_api_key: null,
    jesterSensitivity: 'medium',
    jesterLanguage: null
}, (result) => {
    const userList    = result.userWhitelist;
    const isActive    = result.isJesterActivated;
    const currentHost = window.location.hostname;
    userApiKey        = result.gemini_api_key ? atob(result.gemini_api_key) : null;
    jesterSensitivity = result.jesterSensitivity || 'medium';

    const browserLang  = (navigator.language || '').split('-')[0];
    const savedLang    = result.jesterLanguage;
    const resolvedLang = (savedLang && uiTranslations[savedLang])
        ? savedLang
        : (uiTranslations[browserLang] ? browserLang : 'en');

    tl         = uiTranslations[resolvedLang];
    targetLang = languageMap[resolvedLang] || 'English';

    if (!isActive) return;

    const isSafe =
        builtInWhiteList.some(site => matchesDomain(currentHost, site)) ||
        userList.some(site => matchesDomain(currentHost, site));

    if (isSafe) {
        getTabId().then(tabId => {
            chrome.storage.local.set({
                lastVerdict: {
                    status: "SAFE",
                    reason: "Verified trusted domain (Jester Whitelist).",
                    rating: 0,
                    tabId,
                    hostname: window.location.hostname
                }
            });
        });
        return;
    }

    if (!userApiKey) {
        chrome.runtime.sendMessage({
            action: "updatepopup",
            status: "OFFLINE",
            reason: "Please set your API Key in Settings (⋮) to start protection."
        });
        return;
    }

    const inputs = Array.from(document.querySelectorAll('input, textarea'));
    const { detectedBrand, domainMismatch } = detectBrandInContext();
    const hostname = window.location.hostname.toLowerCase();

    const headers = Array.from(document.querySelectorAll('h1, h2'))
        .map(el => el.innerText.trim()).filter(Boolean);
    const buttons = Array.from(document.querySelectorAll('button, a'))
        .map(el => el.innerText.trim()).filter(Boolean).slice(0, 10);

    const data = {
        hasLogin:       inputs.some(i => i.type === "password"),
        inputCount:     inputs.length,
        textInputs:     inputs.filter(i => i.type === "text" || i.type === "email").length,
        brandMention:   detectedBrand || null,
        domainMismatch: domainMismatch || false,
        headers:        headers.length ? headers : ["None"],
        buttons:        buttons.length ? buttons : ["None"],
        url:            window.location.href
    };

    chrome.storage.local.get("openPhishList", (res) => {
        const list = res.openPhishList || [];
        const normalizedCurrent = window.location.href.split('?')[0].replace(/\/$/, '').toLowerCase();
        const isKnownPhish = list.some(entry => {
            const normalizedEntry = entry.split('?')[0].replace(/\/$/, '').toLowerCase();
            return normalizedCurrent.startsWith(normalizedEntry) || normalizedEntry.startsWith(normalizedCurrent);
        });

        if (isKnownPhish) {
            blockSite("Known phishing site (OpenPhish)", 9);
            chrome.runtime.sendMessage({
                action: "updatepopup",
                status: "DANGER",
                reason: "Detected by OpenPhish database.",
                rating: 9
            });
            return;
        }

        const hasLogin       = data.hasLogin;
        const suspicious     = checkRegex(window.location.href);
        const looksFormHeavy = data.inputCount >= 2 || data.textInputs >= 2;
        const cfg            = sensitivityConfig[jesterSensitivity] || sensitivityConfig.medium;

        if (!suspicious && !hasLogin && !looksFormHeavy && !domainMismatch) {
            checkSafety({ ...data, mode: "light" });
            return;
        }

        if (suspicious && hasLogin && cfg.suspiciousLoginBlock) {
            blockSite("Suspicious login page detected.", 7);
            chrome.runtime.sendMessage({
                action: "updatepopup",
                status: "DANGER",
                reason: "Suspicious login page detected.",
                rating: 7
            });
            return;
        }

        checkSafety(data);
    });
});

async function checkSafety(pageData) {
    function setQuarantine(active) {
        const inputs = document.querySelectorAll('input, textarea, [contenteditable="true"]');
        inputs.forEach(el => {
            if (active) {
                el.disabled = true;
                el.style.filter = 'grayscale(100%) opacity(0.5)';
                el.style.cursor = 'not-allowed';
                if (!el.dataset.oldPlaceholder) el.dataset.oldPlaceholder = el.placeholder || "";
                if ("placeholder" in el) el.placeholder = "Jester AI is scanning... Please wait.";
            } else {
                el.disabled = false;
                el.style.filter = '';
                el.style.cursor = '';
                el.placeholder = el.dataset.oldPlaceholder || "";
            }
        });
    }
    setQuarantine(true);

    const cfg         = sensitivityConfig[jesterSensitivity] || sensitivityConfig.medium;
    const apiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`;
    const prompt      = `You are a cybersecurity expert.

Scan Mode: ${pageData.mode || "deep"}
Brand Mentioned: ${pageData.brandMention || "None"}
Analyze this website for phishing.

URL: ${pageData.url}
Headers: ${pageData.headers.join(", ")}
Buttons: ${pageData.buttons.join(", ")}
Domain Mismatch: ${pageData.domainMismatch}
Login Form Present: ${pageData.hasLogin}
Total Inputs: ${pageData.inputCount}
Text Inputs: ${pageData.textInputs}

Rules:
- If Scan Mode is "light", be lenient. Only flag obvious phishing.
- If Scan Mode is "deep", be strict and detailed.
- Multiple input fields increase suspicion only if combined with other signals
- Pages asking for user data without clear purpose are suspicious
- If a known brand is mentioned in headers/forms but URL does not match → HIGH RISK
- If Domain Mismatch is true → HIGH RISK
- Educational, reference, or informational pages mentioning brands are NOT suspicious

CRITICAL:
- Login form + suspicious URL = HIGH RISK
- Brand impersonation in page title or login form = HIGH RISK
- A page merely referencing or discussing a brand is NOT phishing

Respond ONLY JSON:
{"status":"SAFE" or "DANGER","rating":1-10,"reason":"short explanation in ${targetLang}"}`;

    try {
        const response = await fetch(apiEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': userApiKey },
            body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] })
        });

        const result = await response.json();
        setQuarantine(false);

        if (result.error) {
            chrome.runtime.sendMessage({ action: "updatepopup", status: "ERROR", reason: "API Limit reached or Connection lost." });
            return;
        }

        if (!result.candidates || !result.candidates[0]) throw new Error("Invalid AI response");

        const airesponse = result?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!airesponse) throw new Error("Empty or malformed AI response");

        const jsonMatch     = airesponse.match(/\{[\s\S]*\}/);
        const cleanresponse = jsonMatch ? jsonMatch[0] : airesponse.replace(/```json|```/g, "").trim();
        const verdict       = JSON.parse(cleanresponse);

        getTabId().then(tabId => {
            chrome.storage.local.set({
                lastVerdict: {
                    status:   verdict.status,
                    reason:   verdict.reason,
                    rating:   verdict.rating,
                    tabId,
                    hostname: window.location.hostname
                }
            });
        });

        if (verdict.status === "DANGER" && verdict.rating >= cfg.blockRating) {
            blockSite(verdict.reason, verdict.rating);
            chrome.runtime.sendMessage({ action: "showNotification", title: `Jester: THREAT ${verdict.rating}/10`, message: verdict.reason });
        } else if (verdict.status === "SAFE") {
            chrome.runtime.sendMessage({ action: "captureAndAnalyze", pageData });
        }

        chrome.runtime.sendMessage({ action: "updatepopup", ...verdict });

        if (verdict.rating >= 5) {
            const wayback = await checkWayback(window.location.hostname);
            if (wayback) {
                chrome.storage.local.set({ lastWayback: wayback });
                chrome.runtime.sendMessage({ action: "updateWayback", ...wayback });
            }
        }

    } catch (e) {
        setQuarantine(false);
        if (checkRegex(pageData.url) && pageData.hasLogin && (sensitivityConfig[jesterSensitivity] || sensitivityConfig.medium).suspiciousLoginBlock) {
            blockSite("Failed to verify page safety.", 6);
        }
    }
}

chrome.runtime.onMessage.addListener((message) => {
    if (message.action === "forceBlock") {
        blockSite(message.reason, message.rating);
    }
});
