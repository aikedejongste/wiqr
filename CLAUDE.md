# wifiqr

Web app that generates a print-ready PDF of WiFi QR "stickers" (plain paper, flyer-style — not adhesive stickers).

Live at: https://aikedejongste.github.io/wifiqr/ (may move; keep all paths relative — Vite `base: './'`).

## Product direction

**The PDF is the deliverable.**

- One-page A4 PDF containing **4 identical WiFi stickers in a 2×2 grid**, so the sheet can be cut into four A6 pieces. This layout is fixed: always 4-up A6 on A4.
- User prints on A4 at home and cuts to A6.
- The frontend is for input/design only (SSID, password, colors). Generation should hand off to an API (see below).

### Flow (target architecture)

1. Frontend collects WiFi details + design options.
2. Frontend POSTs to an API.
3. API generates the PDF and saves it to storage under a **public URL containing a hash** (unguessable).
4. Frontend shows that URL as the download link.
5. Storage bucket will get a lifecycle policy later that deletes PDFs older than 1 month (policy lives on the bucket, not in app code).

### API (implemented in `api/`)

- **Go** service: stdlib `net/http` + `go-pdf/fpdf` + `skip2/go-qrcode`. Draws the PDF fully vector — **no headless browser**.
- Low-memory static binary; `api/Dockerfile` builds a ~10 MB distroless image for **Bunny.net Magic Containers**. CI (`.github/workflows/api-container.yml`) tests + builds it on pushes touching `api/` and pushes to `ghcr.io/aikedejongste/wifiqr-api` (`latest` + commit-sha tags).
- Storage: **Bunny.net Storage** (`STORAGE_MODE=bunny`) or local disk for dev (`STORAGE_MODE=local`, default). Env vars documented in `api/main.go` (`loadConfig`) and `.env.example`.
- Frontend sends only a `colorScheme` ID; the server owns the palette (`api/pdf/pdf.go`), which must stay in sync with `src/colorSchemes.js`.
- WiFi QR payload: WPA2/WPA3 both map to `T:WPA` (ZXing spec, best scanner compat) — mirrored in `api/pdf/wifi.go` and `src/components/StickerPreview.jsx`.

### UI

- Two buttons at the bottom of the page:
  1. **Download PDF** — primary action.
  2. **Order printed stickers** — present but **disabled**; print + payment form comes later.
- **Remove** the old options: finish, quantity, pricing, shipping.
- **Keep** the color scheme options — more PDF design options will be added later.

## Current stack

- Frontend: React + Vite + Tailwind, deployed to GitHub Pages via `.github/workflows/deploy.yml` on push to `main`. `VITE_API_URL` (repo variable in CI, `.env` locally) points at the API; defaults to `http://localhost:8080`.
- API: Go service in `api/` (see above). Dev: `cd api && STORAGE_MODE=local go run .`
- `src/components/Configurator.jsx` — input form; `src/components/StickerPreview.jsx` — live preview; `src/components/ActionBar.jsx` — Download PDF + disabled Order button; `src/utils/api.js` — API client.
