const API_BASE = '';

const messagesContainer = document.getElementById('messagesContainer');
const messageInput      = document.getElementById('messageInput');
const sendBtn           = document.getElementById('sendBtn');
const clearBtn          = document.getElementById('clearBtn');
const repoInput         = document.getElementById('repoInput');
const indexBtn          = document.getElementById('indexBtn');
const repoStatus        = document.getElementById('repoStatus');
const repoInfo          = document.getElementById('repoInfo');
const repoName          = document.getElementById('repoName');
const statFiles         = document.getElementById('statFiles');
const statChunks        = document.getElementById('statChunks');
const chatTitle         = document.getElementById('chatTitle');
const loadBtnText       = document.getElementById('loadBtnText');
const recentSection     = document.getElementById('recentSection');
const recentList        = document.getElementById('recentList');

let currentRepo  = null;
let chatHistory  = [];

// ── Son Repolar (localStorage) ─────────────────────────────────
const STORAGE_KEY = 'repochat_recent';
const MAX_RECENT  = 8;

function getRecent() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch { return []; }
}

function saveRecent(url, fileCount) {
    const list    = getRecent().filter(r => r.url !== url);
    const short   = url.replace('https://github.com/', '').split('/').slice(0,2).join('/');
    const date    = new Date().toLocaleDateString('tr-TR', { day:'2-digit', month:'short' });
    list.unshift({ url, short, fileCount, date });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_RECENT)));
    renderRecent();
}

function deleteRecent(url) {
    const list = getRecent().filter(r => r.url !== url);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    renderRecent();
}

function renderRecent() {
    const list = getRecent();
    if (list.length === 0) {
        recentList.innerHTML = '<p class="recent-empty">Henüz repo yüklenmedi.</p>';
        return;
    }
    recentList.innerHTML = '';

    list.forEach(repo => {
        const row = document.createElement('button');
        row.className = 'recent-repo' + (repo.url === currentRepo ? ' active' : '');

        row.innerHTML = `
            <span class="recent-repo-icon">📦</span>
            <span class="recent-repo-info">
                <span class="recent-repo-name">${repo.short}</span>
                <span class="recent-repo-date">${repo.date}${repo.fileCount ? ' · ' + repo.fileCount + ' dosya' : ''}</span>
            </span>
            <button class="recent-repo-del" title="Listeden kaldır">✕</button>
        `;

        row.querySelector('.recent-repo-del').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteRecent(repo.url);
        });

        row.addEventListener('click', () => {
            repoInput.value = repo.url;
            indexRepo();
        });

        recentList.appendChild(row);
    });
}

// ── Repo Yükleme ──────────────────────────────────────────────
indexBtn.addEventListener('click', indexRepo);
repoInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') indexRepo(); });

async function indexRepo() {
    const url = repoInput.value.trim();
    if (!url) return;

    indexBtn.disabled = true;
    loadBtnText.textContent = 'Yükleniyor...';
    setRepoStatus('Repo indexleniyor, lütfen bekle...', 'loading');

    try {
        const res  = await fetch(`${API_BASE}/index`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ repo_url: url }),
        });
        const data = await res.json();

        if (!res.ok) {
            setRepoStatus(`Hata: ${data.detail}`, 'error');
            return;
        }

        currentRepo  = url;
        chatHistory  = [];

        const shortName = url.replace('https://github.com/', '').split('/').slice(0,2).join('/');
        repoName.textContent   = shortName || url;
        statFiles.textContent  = data.file_count  ?? '—';
        statChunks.textContent = data.chunk_count ?? '—';
        repoInfo.classList.remove('hidden');

        chatTitle.textContent = shortName || url;

        saveRecent(url, data.file_count);

        const msg = data.file_count
            ? `✅ ${data.file_count} dosya indexlendi`
            : `✅ ${data.message}`;
        setRepoStatus(msg, 'success');

        messageInput.disabled = false;
        sendBtn.disabled      = false;
        messageInput.focus();
        showWelcomeMessage(shortName);

    } catch {
        setRepoStatus('Sunucuya bağlanılamadı. Backend çalışıyor mu?', 'error');
    } finally {
        indexBtn.disabled    = false;
        loadBtnText.textContent = 'Repo Yükle';
    }
}

function showWelcomeMessage(name) {
    messagesContainer.innerHTML = '';
    addMessage(`**${name}** reposu yüklendi! Kod, dosyalar ve yapı hakkında soru sorabilirsin.`, false);
}

function setRepoStatus(text, type) {
    repoStatus.textContent  = text;
    repoStatus.className    = `repo-status ${type}`;
}

// ── Hızlı Sorular ─────────────────────────────────────────────
document.querySelectorAll('.quick-btn').forEach(btn => {
    btn.addEventListener('click', () => sendMessage(btn.getAttribute('data-message')));
});

// ── Sohbet ────────────────────────────────────────────────────
sendBtn.addEventListener('click', () => sendMessage());
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});

async function sendMessage(text = null) {
    const messageText = text || messageInput.value.trim();
    if (!messageText || !currentRepo) return;

    addMessage(messageText, true);
    messageInput.value    = '';
    messageInput.disabled = true;
    sendBtn.disabled      = true;

    showTypingIndicator();

    try {
        const res = await fetch(`${API_BASE}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                repo_url: currentRepo,
                question: messageText,
                history:  chatHistory.slice(-6),
            }),
        });

        if (!res.ok) {
            const data = await res.json();
            removeTypingIndicator();
            addMessage(`⚠️ ${data.detail}`, false);
            return;
        }

        // Typing indicator ilk token gelene kadar duruyor
        let bubble    = null;
        const reader  = res.body.getReader();
        const decoder = new TextDecoder();
        let fullText  = '';
        let buffer    = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop();

            for (const line of lines) {
                if (!line.startsWith('data: ')) continue;
                const raw = line.slice(6).trim();
                if (raw === '[DONE]') break;
                try {
                    const parsed = JSON.parse(raw);
                    if (parsed && parsed.error) {
                        removeTypingIndicator();
                        addMessage(`⚠️ ${parsed.error}`, false);
                        return;
                    }
                    // İlk token: indicator'ı kaldır, bubble oluştur
                    if (!bubble) {
                        removeTypingIndicator();
                        bubble = createStreamingBubble();
                    }
                    fullText += parsed;
                    bubble.innerHTML = renderText(fullText);
                    scrollToBottom();
                } catch {}
            }
        }

        if (!bubble) removeTypingIndicator(); // hiç token gelmediyse

        chatHistory.push({ role: 'user',      content: messageText });
        chatHistory.push({ role: 'assistant', content: fullText });

    } catch {
        removeTypingIndicator();
        addMessage('Sunucuya bağlanılamadı. 😔', false);
    } finally {
        messageInput.disabled = false;
        sendBtn.disabled      = false;
        messageInput.focus();
    }
}

function createStreamingBubble() {
    clearEmptyState();
    const msg    = document.createElement('div');
    msg.className = 'message bot';
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = '🤖';
    const wrap   = document.createElement('div');
    wrap.className = 'bubble-wrap';
    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    const time   = document.createElement('div');
    time.className = 'message-time';
    time.textContent = getCurrentTime();
    wrap.appendChild(bubble);
    wrap.appendChild(time);
    msg.appendChild(avatar);
    msg.appendChild(wrap);
    messagesContainer.appendChild(msg);
    scrollToBottom();
    return bubble;
}

function renderText(text) {
    return text
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\n/g, '<br>');
}

// ── UI Yardımcıları ───────────────────────────────────────────
function clearEmptyState() {
    const el = messagesContainer.querySelector('.empty-state');
    if (el) el.remove();
}

function getCurrentTime() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function addMessage(content, isUser) {
    clearEmptyState();

    const msg    = document.createElement('div');
    msg.className = `message ${isUser ? 'user' : 'bot'}`;

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = isUser ? '👤' : '🤖';

    const wrap   = document.createElement('div');
    wrap.className = 'bubble-wrap';

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.innerHTML = isUser ? content : renderText(content);

    const time = document.createElement('div');
    time.className   = 'message-time';
    time.textContent = getCurrentTime();

    wrap.appendChild(bubble);
    wrap.appendChild(time);
    msg.appendChild(avatar);
    msg.appendChild(wrap);
    messagesContainer.appendChild(msg);
    scrollToBottom();
}

function showTypingIndicator() {
    clearEmptyState();
    const msg    = document.createElement('div');
    msg.className = 'message bot';
    msg.id        = 'typingIndicator';

    const avatar = document.createElement('div');
    avatar.className   = 'message-avatar';
    avatar.textContent = '🤖';

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.innerHTML = `
        <div class="typing-indicator">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        </div>`;

    msg.appendChild(avatar);
    msg.appendChild(bubble);
    messagesContainer.appendChild(msg);
    scrollToBottom();
}

function removeTypingIndicator() {
    const el = document.getElementById('typingIndicator');
    if (el) el.remove();
}

function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

clearBtn.addEventListener('click', () => {
    if (!confirm('Tüm mesajları silmek istediğinden emin misin?')) return;
    chatHistory = [];
    messagesContainer.innerHTML = `
        <div class="empty-state">
            <div class="empty-icon">🔍</div>
            <h2>Bir repo yükle, sormaya başla</h2>
            <p>Sol taraftaki alana bir GitHub repo URL'i gir ve <strong>Repo Yükle</strong> butonuna bas.</p>
            <div class="empty-chips">
                <span class="empty-chip">📂 Kod analizi</span>
                <span class="empty-chip">🔐 Auth akışları</span>
                <span class="empty-chip">📦 Bağımlılıklar</span>
                <span class="empty-chip">⚙️ Kurulum</span>
            </div>
        </div>`;
});

window.addEventListener('load', () => {
    repoInput.focus();
    renderRecent();
});
