/* ==========================================================================
   AI Chatbot - JavaScript
   ========================================================================== */

// DOM Elementleri
const messagesContainer = document.getElementById('messagesContainer');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const clearBtn = document.getElementById('clearBtn');

// Bot yanıt örnekleri (Backend bağlanmadan önce kullanılır)
const botResponses = {
    'merhaba': 'Merhaba! 👋 Sana nasıl yardımcı olabilirim?',
    'selam': 'Selam! 😊 Bugün hangi konuda yardım istersin?',
    'naber': 'İyiyim, teşekkürler! 🤖 Sen nasılsın? Sana nasıl yardımcı olabilirim?',
    'python': 'Python, öğrenmesi kolay, güçlü bir programlama dilidir! 🐍\n\nÖzellikle web geliştirme, veri bilimi, AI/ML ve otomasyon için harikadır. Başlamak için Python.org\'dan başlayabilirsin!',
    'javascript': 'JavaScript, web sayfalarını interaktif yapan dil! 📜\n\nFrontend (React, Vue) ve backend (Node.js) için kullanılır. MDN Web Docs harika bir kaynaktır!',
    'git': 'Temel Git komutları:\n\n• git init - Repo başlat\n• git add . - Dosyaları ekle\n• git commit -m "mesaj" - Değişiklikleri kaydet\n• git push - GitHub\'a yükle\n• git pull - Güncellemeleri al\n\n🚀',
    'github': 'GitHub, kodlarını paylaşıp işbirliği yapabileceğin platform! 🐙\n\nProfilini güçlü tutmak için: düzenli commit yap, açıklayıcı README yaz, projelerini sergile.',
    'react': 'React, Facebook tarafından geliştirilen popüler bir JS kütüphanesi! ⚛️\n\nComponent-based yapısı, state yönetimi ve hızlı renderlamasıyla öne çıkar. create-react-app veya Vite ile başlayabilirsin!',
    'css': 'CSS, web sayfalarını güzelleştiren stil dili! 🎨\n\nFlexbox ve Grid layout sistemlerini öğrenmen şart. Tailwind CSS de çok popüler!',
    'html': 'HTML, web sayfalarının iskeletini oluşturan işaretleme dili! 🏗️\n\nSemantic etiketleri (header, nav, main, article) kullanarak daha erişilebilir kod yazabilirsin.',
    'teşekkür': 'Rica ederim! 😊 Başka bir sorun var mı?',
    'sağol': 'Ne demek! 🌟 Yardımcı olabildiğime sevindim!',
    'default': [
        'Bu çok ilginç bir soru! 🤔 Daha detay verebilir misin?',
        'Anladım! Bu konuda biraz düşünmem gerek... 💭',
        'Harika soru! Şöyle açıklayabilirim... 💡',
        'Bu güzel bir konu! Sana yardımcı olmaya çalışayım. 🌟',
        'İlginç bir bakış açısı! 🎯 Hangi konuda daha çok bilgi istersin?'
    ]
};

/**
 * Empty state'i temizler (ilk mesaj geldiğinde)
 */
function clearEmptyState() {
    const emptyState = messagesContainer.querySelector('.empty-state');
    if (emptyState) {
        emptyState.remove();
    }
}

/**
 * Şu anki saati formatlar
 */
function getCurrentTime() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
}

/**
 * Yeni mesaj ekler (kullanıcı veya bot)
 */
function addMessage(content, isUser = true) {
    clearEmptyState();

    const message = document.createElement('div');
    message.className = `message ${isUser ? 'user' : 'bot'}`;

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = isUser ? '👤' : '🤖';

    const bubbleWrapper = document.createElement('div');

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    
    // Yeni satırları (\n) <br> ile değiştir
    const formattedContent = content.replace(/\n/g, '<br>');
    bubble.innerHTML = formattedContent;

    const time = document.createElement('div');
    time.className = 'message-time';
    time.textContent = getCurrentTime();

    bubbleWrapper.appendChild(bubble);
    bubbleWrapper.appendChild(time);

    message.appendChild(avatar);
    message.appendChild(bubbleWrapper);

    messagesContainer.appendChild(message);
    scrollToBottom();

    return message;
}

/**
 * Typing indicator gösterir
 */
function showTypingIndicator() {
    clearEmptyState();

    const message = document.createElement('div');
    message.className = 'message bot';
    message.id = 'typingIndicator';

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = '🤖';

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.innerHTML = `
        <div class="typing-indicator">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        </div>
    `;

    message.appendChild(avatar);
    message.appendChild(bubble);
    messagesContainer.appendChild(message);
    scrollToBottom();

    return message;
}

/**
 * Typing indicator'ı kaldırır
 */
function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.remove();
    }
}

/**
 * Mesaj alanını en alta kaydırır
 */
function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

/**
 * Kullanıcı mesajına göre bot yanıtı bulur
 * (Backend yoksa kullanılır - basit anahtar kelime eşleştirme)
 */
function getBotResponse(userMessage) {
    const message = userMessage.toLowerCase();

    // Anahtar kelimelere göre yanıt bul
    for (const [key, response] of Object.entries(botResponses)) {
        if (key !== 'default' && message.includes(key)) {
            return response;
        }
    }

    // Bulamadıysa rastgele default yanıt
    const defaultResponses = botResponses.default;
    return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
}

/**
 * Mesaj gönderir
 */
async function sendMessage(text = null) {
    const messageText = text || messageInput.value.trim();

    if (!messageText) return;

    // Kullanıcı mesajını ekle
    addMessage(messageText, true);
    messageInput.value = '';
    messageInput.focus();
    sendBtn.disabled = true;

    // Typing indicator göster
    showTypingIndicator();

    // Yapay gecikme (gerçekçi his için)
    const delay = 800 + Math.random() * 1200;

    setTimeout(() => {
        removeTypingIndicator();
        const response = getBotResponse(messageText);
        addMessage(response, false);
        sendBtn.disabled = false;
    }, delay);

    /* ==============================================================
       BACKEND BAĞLANTISI (Hazır olduğunda yorumdan çıkar)
       ==============================================================
       
       try {
           const response = await fetch('/api/chat', {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify({ message: messageText })
           });
           
           const data = await response.json();
           removeTypingIndicator();
           addMessage(data.reply, false);
       } catch (error) {
           removeTypingIndicator();
           addMessage('Üzgünüm, bir hata oluştu. 😔', false);
           console.error('Hata:', error);
       } finally {
           sendBtn.disabled = false;
       }
    */
}

/**
 * Sohbeti temizler
 */
function clearChat() {
    if (!confirm('Tüm mesajları silmek istediğinden emin misin?')) return;

    messagesContainer.innerHTML = `
        <div class="empty-state">
            <div class="empty-state-icon">✨</div>
            <h2>Merhaba! Ben senin AI asistanın</h2>
            <p>Aşağıya bir soru yaz ve hemen yardımcı olayım!</p>
            <div class="suggestion-chips">
                <button class="chip" data-message="Python nedir?">🐍 Python nedir?</button>
                <button class="chip" data-message="JavaScript nasıl öğrenilir?">📜 JS öğrenmek</button>
                <button class="chip" data-message="Git komutları neler?">🔧 Git komutları</button>
            </div>
        </div>
    `;

    // Chip'leri yeniden bağla
    attachChipListeners();
}

/**
 * Suggestion chip'lerini event listener ile bağlar
 */
function attachChipListeners() {
    const chips = document.querySelectorAll('.chip');
    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            const message = chip.getAttribute('data-message');
            sendMessage(message);
        });
    });
}

/* ==========================================================================
   Event Listeners
   ========================================================================== */

// Gönder butonuna tıklama
sendBtn.addEventListener('click', () => sendMessage());

// Enter tuşu ile gönder
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// Clear butonuna tıklama
clearBtn.addEventListener('click', clearChat);

// Sayfa yüklendiğinde input'a odaklan
window.addEventListener('load', () => {
    messageInput.focus();
    attachChipListeners();
});

// Konsola hoş geldin mesajı
console.log('%c🤖 AI Chatbot Yüklendi!', 'color: #667eea; font-size: 20px; font-weight: bold;');
console.log('%cBackend bağlamak için script.js dosyasındaki yorum satırlarını incele!', 'color: #764ba2; font-size: 12px;');
