# 🤖 AI Chatbot

Modern, canlı ve eğlenceli bir AI Chatbot arayüzü. HTML, CSS ve Vanilla JavaScript ile geliştirildi.

## ✨ Özellikler

- 🎨 Modern gradient tasarım
- 💬 Smooth animasyonlar ve geçişler
- 📱 Responsive (mobil uyumlu)
- ⚡ Typing indicator (yazıyor göstergesi)
- 🚀 Hızlı önerilen sorular (suggestion chips)
- 🗑️ Sohbeti temizleme özelliği
- ⏰ Mesaj zaman damgaları
- 🎯 Anahtar kelime tabanlı yanıt sistemi
- 🔌 Backend entegrasyonuna hazır

## 🚀 Kurulum

```bash
# Repoyu klonla
git clone https://github.com/kullaniciadi/ai-chatbot.git

# Klasöre gir
cd ai-chatbot

# index.html dosyasını tarayıcıda aç
```

Ya da [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) eklentisi ile VS Code'da çalıştırabilirsin.

## 📁 Dosya Yapısı

```
ai-chatbot/
├── index.html      # Ana HTML dosyası
├── style.css       # Stillemeler
├── script.js       # Frontend mantığı
└── README.md       # Bu dosya
```

## 🔌 Backend Entegrasyonu

`script.js` dosyasındaki `sendMessage` fonksiyonunda backend bağlantısı için yorum satırı bulunmaktadır. Yorumu kaldırıp kendi API endpoint'ini ekleyerek gerçek bir AI ile bağlayabilirsin:

```javascript
const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: messageText })
});

const data = await response.json();
addMessage(data.reply, false);
```

### Önerilen Backend Seçenekleri:
- 🐍 **Python + Flask + OpenAI API**
- 🟢 **Node.js + Express + OpenAI API**
- 🔥 **FastAPI + OpenAI/Anthropic API**

## 🎨 Renk Paleti

| İsim | Hex |
|------|-----|
| Ana Renk 1 | `#667eea` |
| Ana Renk 2 | `#764ba2` |
| Aksan 1 | `#f093fb` |
| Aksan 2 | `#f5576c` |

## 📝 Yapılacaklar (Geliştirilebilir)

- [ ] Backend entegrasyonu (OpenAI/Claude API)
- [ ] Konuşma geçmişi (localStorage)
- [ ] Karanlık mod
- [ ] Ses ile mesaj gönderme
- [ ] Markdown desteği
- [ ] Dosya yükleme
- [ ] Kullanıcı kimlik doğrulaması

## 🤝 Katkıda Bulunma

1. Bu repoyu fork'layın
2. Feature branch'inizi oluşturun (`git checkout -b feature/yeni-ozellik`)
3. Değişikliklerinizi commit'leyin (`git commit -m 'Yeni özellik eklendi'`)
4. Branch'inizi push'layın (`git push origin feature/yeni-ozellik`)
5. Pull Request oluşturun

## 📄 Lisans

MIT Lisansı altında dağıtılmaktadır.

## 👨‍💻 Geliştirici

Yazılım Mühendisliği Öğrencisi tarafından geliştirildi 🎓

---

⭐ Beğendiyseniz yıldız vermeyi unutmayın!
