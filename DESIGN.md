# DESIGN.md - SiagaKur Design System (Nerafinance Spec)

Spesifikasi sistem desain resmi frontend **SiagaKur** (`client/`), diselaraskan penuh dengan token terukur `nerafinance.id-DESIGN.md`.

## 1. Filosofi Visual
- **Atmosfer:** Modern, hangat, optimistis, dan terukur. Memadukan aksen oranye enerjik (`#FF6A00`) secara selektif di atas kanvas putih bersih (`#FFFFFF`) serta lapisan warna netral krem-cokelat hangat (`#F5F3EF`, `#F4EBE0`) dan tinta cokelat espresso (`#291F18`, `#2F240E`).
- **Strategi Kedalaman (*Layered-Micro*):** Hirarki dibentuk pertama lewat *color-blocking* (`#FFFFFF` -> `#F5F3EF` -> `#F4EBE0` -> `#211B17` footer), lalu diperkuat bayangan mikro berlapis yang halus tanpa *drop shadow* berat.
- **Tipografi:** **Satoshi** (Display, Heading, Nav, Tombol, Body) dengan *tight negative letter-spacing* (`-0.025em` s/d `-0.035em`) pada judul besar, dipadukan **Inter** untuk caption, label sekunder, dan angka finansial (`tabular-nums`).

## 2. Token Warna Terukur
| Peran | Hex | Penggunaan |
|---|---|---|
| `canvas` | `#FFFFFF` | Latar halaman utama dan kartu besar |
| `surface` | `#F5F3EF` | Kartu fitur, panel, dan blok informasi |
| `surface-alt` | `#F4EBE0` | Pita *color-blocking* selang-seling |
| `primary` | `#FFF2E6` | Isi tombol kapsul primer dan highlight aktif |
| `on-primary` | `#8A3808` | Teks kontras tinggi di atas `primary` |
| `accent-1` | `#FF6A00` | Aksen CTA, hover link, garis progres, fokus |
| `accent-2` | `#34364A` | Tombol solid besar sekunder |
| `accent-3` | `#DBCABD` | Aksen dekoratif & teks muted di latar gelap |
| `accent-4` | `#514433` | Border / aksen cokelat sedang |
| `accent-5` | `#3C2800` | Bayangan & border transparan hangat |
| `accent-6` | `#EFE0D1` | Teks sekunder di latar espresso gelap |
| `link` | `#414566` | Tautan inline netral (hover ke `#FF6A00`) |
| `ink` | `#291F18` | Judul utama & display |
| `body` | `#2F240E` | Teks paragraf utama & tombol solid gelap |
| `muted` | `#605549` | Teks sekunder & caption |
| `faint` | `#6F6761` | Placeholder & label tersier |
| `border` | `#E0DCD6` | Border halus 1px pada kartu & input |
| `footer-bg` | `#211B17` | Latar penuh footer gelap |
| `footer-fg` | `#FFFAF5` | Teks utama footer gelap |
| `success` | `#176B39` / `#DFF5E4` | Status terverifikasi / pemasukan / disetujui |
| `error` | `#C5221F` / `#FDE7E5` | Status prive / peringatan / ditolak |

## 3. Gradien & Elevasi Terukur
- **Hero Sunlight Gradient:** `linear-gradient(179.422deg, rgb(249, 99, 6) 0.63975%, rgb(253, 243, 155) 223.79%)`
- **Dark Espresso Simulation Card:** `linear-gradient(116deg, rgb(75, 57, 39), rgb(39, 32, 27) 56%, rgb(32, 29, 27))`
- **Shadow SM:** `rgba(50, 36, 23, 0.14) 0px 12px 26px 0px, rgba(255, 255, 255, 0.2) 0px 1px 1px 0px inset`
- **Shadow MD:** `rgba(36, 27, 23, 0.22) 0px 24px 80px 0px`
- **Card Hover:** `border-color: rgba(255, 106, 0, 0.3)`, `box-shadow: rgba(60, 40, 0, 0.09) 0px 12px 28px -12px`, `translateY(-2px)`
- **Focus States:** Tombol `outline: 2px solid rgb(181, 69, 0)`; Input `outline: 2px solid rgb(166, 62, 6)` + `box-shadow: rgba(255, 106, 0, 0.14) 0px 0px 0px 3px`.

## 4. Kontainer, Responsivitas & Cetak
- Lebar maksimum kontainer desktop: `1312px` (`max-w-[1312px]`), turun bersih ke 1 kolom pada mobile (`375px`) dengan target sentuh minimal `44px`.
- Seluruh animasi menghormati `prefers-reduced-motion: reduce`.
- Layout cetak/PDF Dossier KUR (`@media print`) selalu menggunakan latar putih `#FFFFFF` dan tinta gelap `#291F18` berkontras tinggi.
