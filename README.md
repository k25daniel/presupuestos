# Presupuesto Inteligente (GitHub Pages + Firebase)

Aplicación web privada de presupuesto personal/familiar desplegada en **GitHub Pages** y respaldada por **Firebase Authentication (Google Sign-In)** y **Cloud Firestore**.

## Seguridad implementada

1. **Autenticación con Google (`Firebase Auth`)**: Solo permite iniciar sesión con tu cuenta verificada de Gmail (`k25daniel@gmail.com`).
2. **Reglas estrictas de Firestore (`firestore.rules`)**: A nivel de servidor de Google, cualquier lectura o escritura que no provenga de tu cuenta verificada es rechazada automáticamente.
3. **Despliegue automático (`GitHub Actions`)**: Cada push a `main` compila y publica automáticamente en GitHub Pages usando GitHub Secrets.

---

## Pasos de configuración inicial (una sola vez)

### 1. En Firebase Console (`presupuestos-869b0` o tu proyecto)

1. **Habilitar Google Sign-In**:
   - Ve a **Build → Authentication → Sign-in method** → habilita **Google** y guarda.
   - Ve a **Authentication → Settings → Authorized domains** → agrega `k25daniel.github.io`.
2. **Crear / verificar Firestore y publicar reglas**:
   - Ve a **Build → Firestore Database → Reglas (Rules)**.
   - Copia y pega el contenido completo de [`firestore.rules`](./firestore.rules) y haz clic en **Publicar**.
3. **Obtener credenciales Web (`firebaseConfig`)**:
   - Ve a **Configuración del proyecto (⚙️) → General → Tus apps** → selecciona tu app web (o crea una con el botón `</>`).
   - Copia los 6 valores de `firebaseConfig`: `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`.

### 2. En GitHub (`github.com/k25daniel/presupuestos`)

1. **Configurar Secrets**:
   - Ve a **Settings → Secrets and variables → Actions → New repository secret** y agrega:
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_STORAGE_BUCKET`
     - `VITE_FIREBASE_MESSAGING_SENDER_ID`
     - `VITE_FIREBASE_APP_ID`
     - `VITE_ALLOWED_EMAILS` *(valor: `k25daniel@gmail.com`)*
2. **Activar GitHub Pages**:
   - Ve a **Settings → Pages → Build and deployment → Source** → selecciona **GitHub Actions**.
3. **Desplegar**:
   - Haz push a `main` (o ejecuta manualmente el workflow en **Actions → Desplegar en GitHub Pages → Run workflow**).
   - Tu aplicación quedará disponible en: `https://k25daniel.github.io/presupuestos/`

## Desarrollo local

```bash
cp .env.example .env
# Rellena tus valores de Firebase en .env
npm install
npm run dev
```
