# Kamera — do'konlarga mijozlar hisoblagichi

Do'kon kameralaridan olingan video oqim asosida har bir do'konga kirgan/chiqgan
mijozlar sonini real vaqtda hisoblaydigan tizim.

## Arxitektura

```
iPhone (brauzer kamerasi)
        │  JPEG kadrlar (WebSocket)
        ▼
backend/  — FastAPI + YOLOv8 (odamlarni aniqlash va kuzatish)
        │  kirish/chiqish hodisalari → SQLite
        ▼
frontend/ — React dashboard (do'konlar bo'yicha statistika)
```

- **backend/** — Python, FastAPI. `/ws/stream/{store_name}` WebSocket orqali
  kadrlarni qabul qiladi, YOLOv8 bilan odamlarni aniqlab, kadr markazidagi
  chiziqdan o'tishini kuzatib kirish/chiqishni sanaydi. Natijalar SQLite'ga
  yoziladi, `/api/stores/...` orqali o'qiladi.
- **frontend/** — React (Vite). Ikki sahifa: **Kamera** (telefon/noutbuk
  kamerasini ochib backendga oqim yuboradi) va **Statistika** (har bir do'kon
  bo'yicha bugungi va jami kirish/chiqish sonlari).

## Ishga tushirish

### 1. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Birinchi ishga tushirishda `yolov8n.pt` modeli avtomatik yuklab olinadi
(internet talab qiladi).

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Brauzerda `http://localhost:5173` ni oching.

### 3. iPhone orqali test qilish

iOS Safari kamera (`getUserMedia`) ga faqat **HTTPS** orqali yoki
`localhost`'da ruxsat beradi. Kompyuter IP-manzili orqali oddiy `http://`
bilan ochganda kamera ishlamaydi. Ikki yo'l bor:

- **ngrok** (eng oson): `ngrok http 5173` bilan vaqtinchalik HTTPS manzil
  oling va shu havolani iPhone'da oching. Backend manzilini ham xuddi shunday
  tunnellashga yoki ikkalasini bir domenga proksi qilishga to'g'ri keladi.
- **mkcert**: lokal tarmoqda ishonchli sertifikat yaratib, Vite'ni
  `--https` bilan ishga tushirish (`vite.config.js`ga `server.https`
  qo'shiladi).

Ulangandan so'ng Kamera sahifasida do'kon nomini kiritib "Boshlash"ni
bosing — telefon orti kamerasi backendga oqim yubora boshlaydi.

## Jamoa bilan ishlash

- Asosiy branch: `main`. To'g'ridan-to'g'ri `main`ga push qilinmaydi.
- Har bir vazifa uchun alohida branch: `feature/<qisqa-nom>` yoki
  `fix/<qisqa-nom>`.
- O'zgarishlar GitHub'da Pull Request orqali kiritiladi, kamida bitta
  jamoadosh ko'rib chiqadi (review).
- Commit xabarlari qisqa va aniq, nima o'zgarganini emas, nega
  o'zgartirilganini tushuntirsin.

## Keyingi qadamlar

- Kirish chizig'ini (counting line) har bir do'kon uchun moslab sozlash.
- Haqiqiy IP-kameralarga (RTSP) o'tish.
- Hisoblashlarni kunlik/haftalik grafiklar bilan ko'rsatish.
