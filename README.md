# CodeGenius

## Ishga tushirish
    npx serve .        (yoki: python -m http.server 8000)
Internet kerak: muharrir va formatlash kutubxonalari CDN'dan yuklanadi.

## Tuzilma
index.html, css/style.css, js/{i18n,ai,app,admin}.js, proxy/worker.js, assets/logo.svg

## AI ulash
**Lokal, bepul (Ollama):**
1. ollama.com dan o‘rnating, so‘ng: `ollama pull qwen2.5-coder:7b`
2. Sayt manziliga ruxsat bering: `OLLAMA_ORIGINS=http://localhost:8000 ollama serve`
3. Sozlamalar: `http://localhost:11434/v1/chat/completions`, model `qwen2.5-coder:7b`

**Onlayn provayder:** proxy/worker.js ni Cloudflare Workers'ga joylang, API_URL, API_KEY, ORIGIN ni kiriting,
Sozlamalarga Worker manzilini yozing. Origin tekshiruvi to‘liq himoya emas: provayderda limit qo‘ying.

## Joylash
Netlify: papkani sudrab tashlang. GitHub Pages: repoga yuklab, Settings → Pages.

## Test ro‘yxati
- [ ] 3 til va 2 mavzu, mobil menyu
- [ ] Muharrir: Run, Auto, xato ko‘rsatish, saqlash
- [ ] Loyihalar: yaratish, nomlash, nusxa, eksport/import, o‘chirish
- [ ] Format, konverter, lokal xato topish
- [ ] Model ulab AI vositalari va chat

## Admin panel
`#admin` sahifasi. Birinchi kirishda parol o‘rnatiladi. Faqat shu brauzerdagi ma’lumotlarni boshqaradi, haqiqiy himoya emas.
