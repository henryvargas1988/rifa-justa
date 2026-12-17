# Despliegue en Cloudflare Pages

`RifaJusta` es una PWA 100% estática (`app/dist`). No requiere servidor backend ni variables de entorno obligatorias.

## Configuración en Cloudflare Pages

1. Conecta el repositorio de GitHub en **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Configura los parámetros de compilación:
   - **Production branch:** `main`
   - **Framework preset:** `Vite` (o `None`)
   - **Root directory (path):** `app`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Despliega. Cada `git push` a `main` publicará automáticamente la nueva versión por HTTPS.

## Instalación en iPhone (iOS Safari)

1. Abre la URL HTTPS de Cloudflare Pages en **Safari** (iOS).
2. Pulsa el botón **Compartir** y selecciona **Agregar a inicio**.
3. Abre **RifaJusta** desde la pantalla de inicio: se ejecutará en modo independiente (`standalone`) y con caché offline vía Service Worker.
