# DESIGN.md - SiagaKur Design System (Ice Blue · Ocean · Silver 60/30/10)

Spesifikasi sistem desain resmi frontend **SiagaKur** (`client/`), memadukan arsitektur layout modern (floating Liquid Glass header terang, *color-blocking* 60/30/10, sistem tipografi 4-lapis **Bebas Neue + Barlow Condensed + Barlow + JetBrains Mono**, dan *layered-micro shadows*) dengan palet **Ice Blue (60%) · Ocean (30%) · Silver (10%)** yang bersih, segar, dan modern.

## 1. Filosofi Visual
- **Atmosfer:** Dasar **Ice Blue** (`#EEF4FB`) dan permukaan kartu putih bersih (`#FFFFFF`) memberi nuansa ringan dan jernih, **Ocean** (`#1E3E72`) menjadi jangkar kepercayaan finansial pada judul, tombol utama, kartu simulasi, dan footer, sementara aksen **Silver** metalik dingin (`#C8D4E3` / `#DCE5F0`) menggantikan aksen hijau untuk sentuhan modern dan berkelas.
- **Proporsi 60 / 30 / 10:** 60% Main **Ice Blue** (`#EEF4FB` + `#FFFFFF`) -> 30% Second **Ocean** (`#1E3E72` / `#102341`) -> 10% Accent **Silver** (`#C8D4E3` / `#DCE5F0` dengan teks Ocean `#102341`, rasio kontras > 10:1 WCAG AAA).
- **Tipografi 4-Lapis:** **Bebas Neue** (Display utama H1 & Hero), **Barlow Condensed** (Subjudul H2/H3, tombol CTA, & tautan navigasi), **Barlow** (Paragraf isi, formulir, daftar, dan prosa umum), serta **JetBrains Mono** (Kode, rute RBAC, dan detail teknis monospace).

## 2. Token Warna Ice Blue · Ocean · Silver (60 / 30 / 10)
| Peran | Hex | Penggunaan |
|---|---|---|
| `canvas` (Main 60% Ice Blue) | `#EEF4FB` | Latar halaman utama, kanvas body, well dalam |
| `surface` (Kartu Cerah) | `#FFFFFF` | Kartu, panel, modal, tabel, navbar Liquid Glass terang |
| `surface-alt` | `#E4EEF8` | Pita *color-blocking*, header tabel, tray sekunder |
| `ocean` (Second 30% Ocean) | `#1E3E72` | Tombol utama, hero & CTA band, grafik, link aktif |
| `ocean-hover` | `#16305A` | Hover tombol utama Ocean |
| `ink` (Teks Utama) | `#102341` | Judul, isi utama, angka finansial (`tabular-nums`) |
| `silver` (Accent 10% Silver) | `#C8D4E3` / `#DCE5F0` | Pill aksen, tombol hero/CTA silver metalik (teks `#102341`), highlight |
| `silver-border` | `#9FB1C8` | Aksen border metalik & garis tepi hover |
| `muted` (Teks Sekunder) | `#4F6482` | Subteks, caption, label sekunder |
| `border` | `#CFDEEE` | Border halus 1px pada kartu, input, & divider |
| `footer-bg` | `#13294B` | Latar penuh footer Deep Ocean |
| `success` | `#0F6B4A` / `#E6F6EF` | Status terverifikasi / pemasukan / disetujui |
| `warning` | `#92400E` / `#FEF3C7` | Status perlu revisi / perlu tinjauan |
| `error` | `#B91C1C` / `#FEE2E2` | Status prive / peringatan / ditolak |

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
