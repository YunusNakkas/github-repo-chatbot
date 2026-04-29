# GitHub Repo Chatbot — Mimari Dökümanı

## 1. Proje Amacı

Bir GitHub repository'sini "anlayan" ve kullanıcının repo hakkında sorduğu sorulara cevap verebilen bir chatbot.

**Örnek sorular:**
- "Bu projede authentication nasıl çalışıyor?"
- "`UserService` sınıfı nerede tanımlı ve ne işe yarıyor?"
- "Son 10 commit'te ne değişti?"
- "README'de kurulum adımları neler?"

---

## 2. Yüksek Seviye Mimari

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Kullanıcı  │ ──> │   Frontend   │ ──> │   Backend    │
│   (Browser)  │     │  (Next.js /  │     │  (FastAPI /  │
│              │ <── │   React)     │ <── │   Express)   │
└──────────────┘     └──────────────┘     └──────┬───────┘
                                                 │
                            ┌────────────────────┼────────────────────┐
                            │                    │                    │
                            ▼                    ▼                    ▼
                   ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
                   │  GitHub API  │    │  Vector DB   │    │  Claude API  │
                   │  (octokit)   │    │  (Chroma /   │    │  (Anthropic) │
                   │              │    │   Pinecone)  │    │              │
                   └──────────────┘    └──────────────┘    └──────────────┘
```

---

## 3. Bileşenler

### 3.1 Frontend
- **Teknoloji:** Next.js (React) veya basit HTML/CSS/JS
- **Görev:** Chat arayüzü, mesaj geçmişi, repo URL girişi
- **Anahtar ekranlar:**
  - Repo URL girme ekranı
  - Chat ekranı (mesaj listesi + input)
  - Indexleme durumu göstergesi (progress bar)

### 3.2 Backend
- **Teknoloji:** Python (FastAPI) **veya** Node.js (Express)
- **Görev:**
  - Frontend'ten gelen istekleri karşılamak
  - GitHub'dan repo verisini çekmek
  - Embedding üretmek
  - Vector DB'ye yazmak / sorgulamak
  - Claude API'ye prompt gönderip cevap almak
- **Endpoint'ler:**
  - `POST /index` — Repo URL'ini al, indexlemeyi başlat
  - `POST /chat` — Soru gönder, cevap al
  - `GET /status/:repoId` — Indexleme durumu

### 3.3 GitHub Veri Toplama
- **Kütüphane:** `PyGithub` (Python) veya `octokit` (Node)
- **Çekilecek veriler:**
  - Repo dosyaları (kaynak kod, README, dokümanlar)
  - Issue'lar ve yorumları
  - Pull request'ler ve açıklamaları
  - Son N commit mesajı
- **Filtreleme:**
  - `.git/`, `node_modules/`, `dist/`, binary dosyalar atlanır
  - Çok büyük dosyalar (>1MB) atlanır veya parçalanır

### 3.4 Chunking (Parçalama)
- **Neden:** LLM'lerin context limiti var; ayrıca embedding'ler küçük metin parçalarında daha doğru çalışır.
- **Strateji:**
  - Kod dosyaları: fonksiyon/sınıf bazlı bölme (tree-sitter ile AST parsing — opsiyonel)
  - Markdown: başlık bazlı bölme
  - Basit yaklaşım: 500-1000 token'lık parçalar, %10 overlap
- **Her chunk'a metadata ekle:** `{ file_path, language, chunk_index }`

### 3.5 Embedding & Vector DB (RAG'ın kalbi)
- **Embedding modeli:**
  - OpenAI `text-embedding-3-small` (ucuz, kaliteli)
  - veya Voyage AI `voyage-code-2` (kod için optimize)
- **Vector DB seçenekleri:**
  - **Chroma** — lokal, kurulumu kolay, öğrenmek için ideal ✅
  - Pinecone — managed, ücretsiz tier var
  - pgvector (Postgres uzantısı) — zaten Postgres kullanıyorsan
- **Akış:**
  1. Her chunk'ı embedding modeline gönder → vektör al
  2. Vektörü + chunk metnini + metadata'yı DB'ye yaz
  3. Sorgu geldiğinde: soruyu da embedding'e çevir, cosine similarity ile en yakın N (genelde 5-10) chunk'ı çek

### 3.6 LLM Katmanı (Claude API)
- **Model:** `claude-haiku-4-5` (hızlı, ucuz) → MVP için
- **Upgrade yolu:** `claude-sonnet-4-6` (daha kaliteli cevaplar)
- **Prompt yapısı:**
  ```
  System: Sen bir GitHub repo asistanısın. Aşağıdaki kod parçalarını
  kullanarak kullanıcının sorusunu cevapla. Bilmediğin şeyi uydurma.

  Context:
  [retrieved chunks burada]

  User: [kullanıcı sorusu]
  ```
- **Prompt caching kullan** — system prompt + sık kullanılan context'i cache'le, maliyet 10x düşer.

### 3.7 RAG Pipeline (Soru → Cevap akışı)

```
Kullanıcı sorusu
      │
      ▼
[1] Soruyu embedding'e çevir
      │
      ▼
[2] Vector DB'de top-K benzer chunk'ı bul
      │
      ▼
[3] Chunk'ları prompt'a yerleştir
      │
      ▼
[4] Claude API'ye gönder
      │
      ▼
[5] Cevabı stream olarak frontend'e dön
```

---

## 4. Veri Akışı (İki Ana Senaryo)

### Senaryo A: Yeni Repo Indexleme
1. Kullanıcı repo URL'i girer (`github.com/owner/repo`)
2. Backend GitHub API ile repo'yu klonlar / dosyaları çeker
3. Dosyalar chunk'lara bölünür
4. Her chunk için embedding üretilir
5. Vector DB'ye yazılır
6. Frontend'e "hazır" sinyali döner

### Senaryo B: Soru Cevaplama
1. Kullanıcı chat'e soru yazar
2. Backend soruyu embedding'e çevirir
3. Vector DB'den top-K chunk çekilir
4. Chunk'lar + soru Claude'a gönderilir
5. Cevap stream olarak kullanıcıya akar

---

## 5. Teknoloji Stack Önerisi (MVP)

| Katman          | Seçim                          | Neden                                 |
|-----------------|--------------------------------|---------------------------------------|
| Frontend        | Next.js + Tailwind             | Hızlı kurulum, modern, deploy kolay   |
| Backend         | Python + FastAPI               | AI ekosistemi Python'da güçlü         |
| GitHub          | PyGithub                       | Resmi-benzeri, iyi dökümantasyon      |
| Embeddings      | OpenAI text-embedding-3-small  | Ucuz, yeterince iyi                   |
| Vector DB       | ChromaDB (lokal)               | Setup yok, dosya bazlı, öğrenmek için |
| LLM             | Claude Haiku 4.5               | Hızlı, ucuz, MVP için yeterli         |
| Hosting (sonra) | Vercel (FE) + Railway (BE)     | Ücretsiz tier, kolay deploy           |

---

## 6. Geliştirme Yol Haritası (Adım Adım)

### Faz 1 — Temel İşleyen Sürüm (1-2 hafta)
- [ ] Boş FastAPI projesi kur
- [ ] GitHub'dan tek bir repo'nun dosyalarını çekmeyi başar (PyGithub)
- [ ] Dosyaları basit chunk'lara böl
- [ ] ChromaDB'ye embedding'leri yaz
- [ ] Soru → top-K retrieval → Claude → cevap akışını CLI'da çalıştır

### Faz 2 — Web Arayüzü (1 hafta)
- [ ] Next.js frontend kur
- [ ] Chat UI yap (mesaj listesi + input)
- [ ] Backend ile bağla (REST veya SSE/streaming)
- [ ] Repo URL girme ekranı

### Faz 3 — İyileştirmeler
- [ ] Kod-aware chunking (fonksiyon bazlı)
- [ ] Issue/PR verisi de indexle
- [ ] Source citation (cevapta hangi dosyadan geldiğini göster)
- [ ] Conversation history (önceki mesajları context'e ekle)
- [ ] Prompt caching ile maliyet düşürme

### Faz 4 — Production Hazırlığı (opsiyonel)
- [ ] Auth (kullanıcı sistemi)
- [ ] Rate limiting
- [ ] Background job queue (büyük repo'lar için)
- [ ] Deploy (Vercel + Railway)

---

## 7. Riskler ve Dikkat Edilecekler

- **Maliyet:** Embedding ve LLM çağrıları paralı. Geliştirme sırasında küçük repo'larla test et.
- **GitHub Rate Limit:** Authenticated istek 5000/saat. Token kullan.
- **Büyük repo'lar:** 10K+ dosyalı repo'lar indexleme süresi uzun olur — async/job queue gerekir.
- **Hassas veri:** Private repo'larda token güvenliği kritik — env var olarak sakla, log'a yazma.
- **Hallucination:** Modelin uydurmasını engelle — prompt'ta "bilmiyorsan bilmiyorum de" yaz, cevapta kaynak göster.

---

## 8. Klasör Yapısı (Önerilen)

```
chatbot/
├── ARCHITECTURE.md          # bu dosya
├── README.md
├── backend/
│   ├── main.py              # FastAPI app
│   ├── github_loader.py     # repo çekme
│   ├── chunker.py           # parçalama
│   ├── embedder.py          # embedding üretme
│   ├── vector_store.py      # ChromaDB wrapper
│   ├── chat.py              # Claude API + RAG
│   └── requirements.txt
├── frontend/
│   ├── app/
│   ├── components/
│   └── package.json
└── .env.example
```

---

## 9. Sonraki Adım

Bu dökümanı okuyup hangi teknoloji seçimleriyle gitmek istediğine karar ver. Sonra **Faz 1**'in ilk adımıyla başlayalım: FastAPI projesini kurup GitHub'dan ilk dosyayı çekmek.
