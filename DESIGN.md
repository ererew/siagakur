# DESIGN.md - SiagaKur Design System (Clean Blue Fintech)

Spesifikasi sistem desain resmi frontend **SiagaKur** (`client/`), memadukan arsitektur layout modern (sticky header, *color-blocking* selang-seling, tipografi **Satoshi + Inter**, dan *layered-micro shadows*) dengan palet **Clean Fintech Blue** yang bersih, terpercaya, dan berkontras tinggi.

## 1. Filosofi Visual
- **Atmosfer:** Bersih, modern, tenang, dan profesional ala aplikasi perbankan digital. Menggunakan kanvas putih bersih (`#FFFFFF`), lapisan biru-abu lembut (`#F4F7FC`, `#EBF2FE`), aksen biru kobalt (`#2563EB`), dan tinta biru-slate gelap (`#0F172A`, `#1E293B`).
- **Strategi Kedalaman (*Layered-Micro*):** Hirarki dibentuk lewat *color-blocking* (`#FFFFFF` -> `#F4F7FC` -> `#EBF2FE` -> `#0B1328` footer) ditambah bayangan mikro lembut berbasis slate gelap (`rgba(15, 23, 42, ...)`).
- **Tipografi:** **Satoshi** (Display, Heading, Nav, Tombol, Body) dengan *tight negative letter-spacing* (`-0.025em` s/d `-0.035em`) pada judul besar, dipadukan **Inter** untuk caption, label sekunder, dan angka finansial (`tabular-nums`).

## 2. Token Warna Clean Blue
| Peran | Hex | Penggunaan |
|---|---|---|
| `canvas` | `#FFFFFF` | Latar halaman utama dan kartu besar |
| `surface` | `#F4F7FC` | Kartu fitur, panel, dan blok informasi |
| `surface-alt` | `#EBF2FE` | Pita *color-blocking* selang-seling |
| `primary` | `#E8F1FF` | Isi tombol kapsul primer dan highlight aktif |
| `on-primary` | `#1249B8` | Teks kontras tinggi di atas `primary` (7,1:1 WCAG AA) |
| `accent-1` | `#2563EB` | Aksen CTA, hover link, garis progres, fokus |
| `accent-hover` | `#1D4ED8` | Hover tombol dan focus outline |
| `accent-2` | `#1E293B` | Tombol solid sekunder |
| `ink` | `#0F172A` | Judul utama, display, dan tombol solid gelap |
| `body` | `#1E293B` | Teks paragraf utama |
| `muted` | `#475569` | Teks sekunder & caption |
| `faint` | `#64748B` | Placeholder & label tersier |
| `border` | `#DCE4F0` | Border halus 1px pada kartu & input |
| `footer-bg` | `#0B1328` | Latar penuh footer gelap midnight navy |
| `footer-fg` | `#F8FAFC` | Teks utama footer gelap |
| `success` | `#176B39` / `#DFF5E4` | Status terverifikasi / pemasukan / disetujui |
| `error` | `#C5221F` / `#FDE7E5` | Status prive / peringatan / ditolak |

## 3. Gradien & Elevasi
- **Hero Clean Sky Gradient:** `linear-gradient(168deg, #1249B8 0%, #2563EB 54%, #60A5FA 135%)`
- **Dark Navy Simulation Card:** `linear-gradient(125deg, #0F2557 0%, #101D3A 56%, #0B1328 100%)` + kontur topografi biru muda (`#BFD7FF`)
- **Shadow SM:** `rgba(15, 23, 42, 0.12) 0px 12px 26px 0px, rgba(255, 255, 255, 0.2) 0px 1px 1px 0px inset`
- **Shadow MD:** `rgba(15, 23, 42, 0.18) 0px 24px 72px -12px`
- **Card Hover:** `border-color: rgba(37, 99, 235, 0.35)`, `box-shadow: rgba(15, 23, 42, 0.08) 0px 12px 28px -12px`, `translateY(-2px)`
- **Focus States:** Tombol `outline: 2px solid #1D4ED8`; Input `outline: 2px solid #1D4ED8` + `box-shadow: rgba(37, 99, 235, 0.16) 0px 0px 0px 3px`.

## 4. Kontainer, Responsivitas & Cetak
- Lebar maksimum kontainer desktop: `1312px` (`max-w-[1312px]`), responsif mulus ke 1 kolom pada mobile (`375px`) dengan target sentuh minimal `44px`.
- Seluruh animasi menghormati `prefers-reduced-motion: reduce`.
- Layout cetak/PDF Dossier KUR (`@media print`) selalu menggunakan latar putih `#FFFFFF` dan tinta gelap `#0F172A` berkontras tinggi.
