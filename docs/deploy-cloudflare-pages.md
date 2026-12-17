# Despliegue en Cloudflare Pages

`RifaJusta` es una PWA (`app/dist`) alojada en **`https://rifa-justa.pages.dev`** con Pages Functions (`app/functions/api/ocr-names.ts`) para el OCR híbrido. No requiere variables de entorno obligatorias para funcionar (tiene fallback local).

## Configuración en Cloudflare Pages

1. Conecta el repositorio de GitHub en **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Configura los parámetros de compilación:
   - **Production branch:** `main`
   - **Framework preset:** `Vite` (o `None`)
   - **Root directory (path):** `app`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. *(Opcional recomendado para OCR híbrido con IA)* En **Settings → Variables and secrets** y **Settings → Bindings**:
   - Agrega el secreto **`GEMINI_API_KEY`** (desde Google AI Studio) para el Nivel 1 (**`gemini-3.5-flash-lite`**, con fallback automático a `gemini-2.5-flash`).
   - Agrega un binding de **Workers AI** con nombre **`AI`** para el Nivel 2 (**Cloudflare Workers AI**, `@cf/meta/llama-3.2-11b-vision-instruct`).
   - Si no configuras ninguno o se agota la cuota gratuita del día, la app cae automáticamente al Nivel 3 (**Tesseract.js local**).
4. Despliega. Cada `git push` a `main` publicará automáticamente la nueva versión por HTTPS.

## Instalación en iPhone (iOS Safari)

1. Abre la URL HTTPS de Cloudflare Pages en **Safari** (iOS).
2. Pulsa el botón **Compartir** y selecciona **Agregar a inicio**.
3. Abre **RifaJusta** desde la pantalla de inicio: se ejecutará en modo independiente (`standalone`) y con caché offline vía Service Worker.
