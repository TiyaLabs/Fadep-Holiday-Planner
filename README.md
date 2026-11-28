# FaDepPlanner

Website pribadi khusus berdua untuk menyusun rencana liburan, menandai lokasi di peta interaktif, mencatat tabungan serta pengeluaran, dan menyimpan album foto serta video perjalanan.

## Konfigurasi

Salin `.env.example` menjadi `.env.local` lalu sesuaikan nama tampilan kalian:

```env
PARTNER_ONE_NAME=Nama Kamu
PARTNER_TWO_NAME=Nama Pasangan
```

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000` (atau bagikan URL hosting ke pasangan untuk langsung masuk tanpa halaman login). Meta `robots: noindex, nofollow` aktif agar halaman tidak diindeks mesin pencari.

## Penyimpanan Data & Media

Semua rencana liburan disimpan di `data/trips.json` dan semua foto, video, serta e-tiket disimpan di `data/uploads/` (diabaikan oleh git dan disajikan melalui `/api/media/*`).
