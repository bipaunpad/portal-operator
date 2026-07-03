# Portal Operator BIPA Unpad

Static site vanilla HTML/CSS/JS untuk operator BIPA Pusat Bahasa FIB Universitas Padjadjaran.

## Arsitektur

- Frontend: GitHub Pages
- Backend/API: Google Apps Script Web App
- Database: Google Sheet struktur Excel BIPA + `placement_submissions`

## File penting

```txt
index.html
config/endpoints.js
assets/css/styles.css
assets/js/app.js
```

## Konfigurasi endpoint

URL Apps Script sudah diisi di:

```js
config/endpoints.js
```

Jika deploy Apps Script berubah, ganti `BASE_URL`.

## Cara deploy ke GitHub Pages

1. Buat repo di org GitHub `bipaunpad` dengan nama `portal-operator`.
2. Upload semua isi folder ini ke repo.
3. Buka repo → Settings → Pages.
4. Source: Deploy from a branch.
5. Branch: `main`, folder: `/root`.
6. Save.
7. Buka: `https://bipaunpad.github.io/portal-operator/`.

## Catatan

Password operator tidak ada di repo ini. Password disimpan di Apps Script `Script Properties` sebagai `OPERATOR_PASSWORD`.
