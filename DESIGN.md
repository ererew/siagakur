# DESIGN.md - SiagaKur Design System (Midnight Navy — Palet 04)

Spesifikasi sistem desain resmi frontend **SiagaKur** (`client/`), memadukan arsitektur layout modern (floating Liquid Glass header gelap, *color-blocking* 60/30/10, sistem tipografi 4-lapis **Bebas Neue + Barlow Condensed + Barlow + JetBrains Mono**, dan *layered-micro shadows*) dengan palet **Midnight Navy (Navy & Biru Perak)** yang tenang, aman, dan berwibawa ala institusi finansial B2B.

## 1. Filosofi Visual
- **Atmosfer:** Biru tua pekat (`#0C1B33`) memberi rasa aman dan profesional, permukaan kartu navy (`#16294A`) menjaga kedalaman visual tanpa kebisingan, dan aksen biru perak dingin (`#8FB4E3`) menjaga tampilan tetap bersih, modern, dan berkontras tinggi.
- **Proporsi 60 / 30 / 10:** 60% Latar `#0C1B33` -> 30% Permukaan `#16294A` -> 10% Aksen `#8FB4E3` (CTA utama dengan teks gelap `#0C1B33`, rasio kontras 9,6:1 WCAG AAA).
- **Tipografi 4-Lapis:** **Bebas Neue** (Display utama H1 & Hero), **Barlow Condensed** (Subjudul H2/H3, tombol CTA, & tautan navigasi), **Barlow** (Paragraf isi, formulir, daftar, dan prosa umum), serta **JetBrains Mono** (Kode, rute RBAC, dan detail teknis monospace).

## 2. Token Warna Midnight Navy (Palet 04)
| Peran | Hex | Penggunaan |
|---|---|---|
| `canvas` (Latar 60%) | `#0C1B33` | Latar halaman utama, kanvas body, input, well dalam |
| `surface` (Permukaan 30%) | `#16294A` | Kartu, panel, modal, tabel, navbar Liquid Glass gelap |
| `surface-alt` | `#10223F` / `#1B3259` | Pita *color-blocking*, header tabel, hover baris |
| `ink` (Teks Utama) | `#EEF1F6` | Judul, isi utama, angka finansial (`tabular-nums`) |
| `accent` (Aksen 10%) | `#8FB4E3` | Tombol CTA utama (teks `#0C1B33`), link aktif, progres, fokus |
| `accent-hover` | `#A8C6ED` | Hover tombol CTA & highlight interaktif |
| `muted` (Redup) | `#8793A8` | Subteks, caption, label sekunder, placeholder |
| `border` | `#27406B` | Border halus 1px pada kartu, input, & divider |
| `footer-bg` | `#081326` | Latar penuh footer gelap |
| `success` | `#6EE7B7` / `#0D3B2E` | Status terverifikasi / pemasukan / disetujui |
| `warning` | `#FCD34D` / `#3B2B10` | Status perlu revisi / perlu tinjauan |
| `error` | `#FCA5A5` / `#3D1522` | Status prive / peringatan / ditolak |

## 3. Aturan Tipografi (Bebas Neue + Barlow Condensed + Barlow + JetBrains Mono)

### Hierarki Font & Token CSS
| Peran | Font Utama (Google Fonts) | Tumpukan Cadangan (*Fallback Stack*) | Token CSS | Penggunaan & Karakteristik |
|---|---|---|---|---|
| **Tampilan Utama** | **Bebas Neue** (`400`) | `'Bebas Neue', 'Arial Black', sans-serif` | `--font-display` | Judul Hero (`.nera-display-xl`), judul section besar (`.nera-display-sm`), judul halaman portal (`.siaga-page-h1`), wordmark footer (`.nera-display-xxl`). Display kapital tegas tanpa faux-bold (`weight: 400`), tracking positif `0.02em`–`0.04em`. |
| **Font Sekunder** | **Barlow Condensed** (`500;600;700`) | `'Barlow Condensed', 'Helvetica Condensed', sans-serif` | `--font-secondary` | Subjudul section (`.siaga-section-h2`), judul kartu (`.nera-heading-sm`, `h2`/`h3`), tombol CTA utama, dan tautan navigasi. Sempit, ramah kapital semua, presisi tinggi. |
| **Teks & Prosa** | **Barlow** (`400;500;600;700`) | `'Barlow', 'Helvetica', sans-serif` | `--font-sans` | Paragraf isi, daftar, formulir, tabel, dan prosa umum (`max-w-[65ch]`, `leading-relaxed`). Kepribadian terbuka, netral, dan mudah dipahami. |
| **Monospace / Kode** | **JetBrains Mono** (`400;500;600;700`) | `'JetBrains Mono', 'Courier New', monospace` | `--font-mono` | Elemen `code`, `pre`, pill rute RBAC (`/workspace`, `/pembina`, `/bank`, `/admin`), path log error, dan detail teknis. Lebar tetap dengan x-height tinggi. |

### Skala Terukur
| Kelas | Font | Ukuran (Mobile -> Desktop) | Weight | Line Height | Letter Spacing | Penggunaan |
|---|---|---|---|---|---|---|
| `.nera-display-xxl` | Bebas Neue | `clamp(64px, 15vw, 196px)` | `400` | `0.88` | `0.04em` | Wordmark raksasa di footer |
| `.nera-display-xl` | Bebas Neue | `48px` -> `clamp(64px, 6.4vw, 90px)` | `400` | `0.96` | `0.03em` -> `0.025em` | Judul utama Hero |
| `.nera-display-sm` | Bebas Neue | `40px` -> `62px` | `400` | `1.02` | `0.025em` -> `0.02em` | Judul section utama |
| `.siaga-page-h1` | Bebas Neue | `clamp(2.25rem, 3.4vw, 3rem)` | `400` | `1.02` | `0.025em` | Judul halaman portal (Auth, UMKM, Pembina, Bank, Admin) |
| `.siaga-section-h2` | Barlow Condensed | `clamp(1.375rem, 1.8vw, 1.625rem)` | `700` | `1.18` | `0.01em` | Subjudul panel & section dashboard |
| `.nera-heading-sm` | Barlow Condensed | `24px` -> `28px` | `700` | `1.18` | `0.01em` -> `0.008em` | Judul kartu fitur |
| `.nera-link-xl` | Barlow Condensed | `24px` -> `30px` | `600` | `1.15` | `0.01em` -> `0.008em` | Tautan editorial besar band gelap |
| Prosa & Tabel | Barlow | `14px`–`16px` (min `12px` label) | `400`–`600` | `1.55`–`1.65` | `0` | Paragraf isi (`max-w-[65ch]`) & angka `tabular-nums` |
| Kode & Rute | JetBrains Mono | `12px`–`13px` | `500`–`600` | `1.5` | `0` | Rute RBAC, log server, dan detail teknis |

## 4. Gradien, Komponen & Elevasi
- **Hero Clean Sky Gradient (`179.422deg`):** `linear-gradient(179.422deg, #1249B8 0.63975%, #2563EB 68%, #93C5FD 223.79%)`
- **Split Color-Block Band (`18%`):** `linear-gradient(180deg, #2563EB 18%, #F4F7FC 18%)`
- **Dark Navy CTA Band (`116deg`):** `linear-gradient(116deg, #163063 0%, #0F1C3A 56%, #0B1328 100%)`
- **Dark Navy Simulation Card:** `linear-gradient(125deg, #0F2557 0%, #101D3A 56%, #0B1328 100%)` + kontur topografi biru muda (`#BFD7FF`)
- **Eyebrow Badge (`badge-filled`):** tinggi min `32px`, `padding: 3px 11px`, isi `rgba(0, 0, 0, 0.05)`, border `1px solid rgba(255, 255, 255, 0.3)`
- **Tombol Hero:** Filled putih (`38px` desktop, min `44px` mobile, teks `#1249B8`) + Outline-LG (min `44px`, `border: 1px solid rgba(255, 255, 255, 0.3)` dengan panah melingkar)
- **Shadow SM:** `rgba(15, 23, 42, 0.12) 0px 12px 26px 0px, rgba(255, 255, 255, 0.2) 0px 1px 1px 0px inset`
- **Shadow MD:** `rgba(15, 23, 42, 0.18) 0px 24px 72px -12px`
- **Card Hover:** `border-color: rgba(37, 99, 235, 0.3)`, `box-shadow: rgba(15, 23, 42, 0.09) 0px 12px 28px -12px`, `translateY(-2px)`
- **Card-LG Hover:** `border-color: rgba(37, 99, 235, 0.45)`, `box-shadow: rgba(15, 23, 42, 0.18) 0px 10px 24px -14px`, `translateY(-2px)`
- **Focus States:** Tombol `outline: 2px solid #1D4ED8`; Input `outline: 2px solid #1D4ED8` + `box-shadow: rgba(37, 99, 235, 0.16) 0px 0px 0px 3px`.
- **Footer:** Padding `56px` atas / `28px` bawah (`pt-14 sm:pb-7`), wordmark Display XXL di dalam container `overflow-hidden`.

## 5. Kontainer, Responsivitas & Cetak
- Lebar maksimum kontainer desktop: `1312px` (`max-w-[1312px]`), responsif mulus ke 1 kolom pada mobile (`375px`) dengan target sentuh minimal `44px`.
- Seluruh animasi menghormati `prefers-reduced-motion: reduce`.
- Layout cetak/PDF Dossier KUR (`@media print`) selalu menggunakan latar putih `#FFFFFF` dan tinta gelap `#0F172A` berkontras tinggi.
