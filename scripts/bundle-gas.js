import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const GAS_DIR = path.join(ROOT_DIR, 'gas');

console.log('🚀 Iniciando compilación de React para Google Apps Script...');

// 1. Compilar Vite
execSync('npm run build', { cwd: ROOT_DIR, stdio: 'inherit' });

// 2. Leer index.html generado en dist
const distHtmlPath = path.join(DIST_DIR, 'index.html');
if (!fs.existsSync(distHtmlPath)) {
  console.error('❌ Error: no se encontró dist/index.html tras la compilación.');
  process.exit(1);
}

const html = fs.readFileSync(distHtmlPath, 'utf-8');

// 3. Extraer contenido de CSS
let cssContent = '';
const cssMatch = html.match(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+)["'][^>]*>/i);
if (cssMatch) {
  const cssHref = cssMatch[1].replace(/^\//, '');
  const cssPath = path.join(DIST_DIR, cssHref);
  if (fs.existsSync(cssPath)) {
    cssContent = fs.readFileSync(cssPath, 'utf-8');
    console.log(`✓ CSS localizado: ${cssHref} (${(cssContent.length / 1024).toFixed(1)} KB)`);
  }
}

// 4. Extraer contenido de JavaScript (IIFE Bundle)
let jsContent = '';
const bundlePath = path.join(DIST_DIR, 'assets', 'bundle.js');
if (fs.existsSync(bundlePath)) {
  jsContent = fs.readFileSync(bundlePath, 'utf-8');
  console.log(`✓ JavaScript localizado (IIFE bundle): assets/bundle.js (${(jsContent.length / 1024).toFixed(1)} KB)`);
} else {
  const jsMatch = html.match(/<script[^>]+src=["'](\/assets\/[^"']+)["'][^>]*><\/script>/i);
  if (jsMatch) {
    const jsHref = jsMatch[1].replace(/^\//, '');
    const jsPath = path.join(DIST_DIR, jsHref);
    if (fs.existsSync(jsPath)) {
      jsContent = fs.readFileSync(jsPath, 'utf-8');
      console.log(`✓ JavaScript localizado: ${jsHref} (${(jsContent.length / 1024).toFixed(1)} KB)`);
    }
  }
}

if (!jsContent) {
  console.error('❌ Error: no se encontró el archivo JavaScript compilado.');
  process.exit(1);
}

// Convertir el bundle JS a Base64 para blindarlo al 100% contra el parser HTML / sanitizador de Google Apps Script HtmlService.
// Base64 contiene ÚNICAMENTE caracteres alfanuméricos seguros [A-Za-z0-9+/=], eliminando cualquier riesgo de truncamiento,
// problemas con tags <script>, comillas, entidades HTML o errores de 'Unexpected token'.
const b64Bundle = Buffer.from(jsContent, 'utf-8').toString('base64');
console.log(`✓ Bundle blindado en Base64: ${(b64Bundle.length / 1024).toFixed(1)} KB`);

// 5. Construir HTML limpio, 100% compatible con el parser de Google Apps Script HtmlService
const cleanGasHtml = `<!DOCTYPE html>
<html lang="es">
<head>
  <base target="_top">
  <meta charset="UTF-8">
  <title>Presupuesto Inteligente | Familiar & Personal</title>
  <!-- Google Fonts: Plus Jakarta Sans & JetBrains Mono -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
${cssContent}
  </style>
</head>
<body>
  <div id="root">
    <div style="min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #090d16; color: #10b981; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center; padding: 24px;">
      <div style="width: 44px; height: 44px; border: 3px solid rgba(16, 185, 129, 0.2); border-top-color: #10b981; border-radius: 50%; animation: gasSpin 0.7s linear infinite; margin-bottom: 16px;"></div>
      <div style="font-size: 0.95rem; font-weight: 700; color: #f8fafc; margin-bottom: 4px;">Presupuesto Inteligente</div>
      <div style="font-size: 0.82rem; color: #94a3b8;">Cargando interfaz...</div>
      <div id="gas-error-box" style="display: none; margin-top: 20px; max-width: 460px; padding: 14px 16px; border-radius: 12px; background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.4); color: #fca5a5; font-size: 0.82rem; text-align: left; line-height: 1.45; word-break: break-all; white-space: pre-wrap;"></div>
    </div>
  </div>
  <style>
    @keyframes gasSpin { to { transform: rotate(360deg); } }
  </style>
  <script id="gas-app-data" type="text/plain">
${b64Bundle}
  </script>
  <script>
    (function() {
      // Captura global de errores antes y durante la ejecución
      window.addEventListener('error', function(e) {
        console.error('Error global capturado:', e);
        var box = document.getElementById('gas-error-box');
        if (box) {
          box.style.display = 'block';
          var msg = 'Error al ejecutar: ' + (e.message || e);
          if (e.lineno) msg += ' (Línea ' + e.lineno + ':' + e.colno + ')';
          if (e.error && e.error.stack) msg += '\\n\\n' + e.error.stack;
          box.innerText = msg;
        }
      });
      window.addEventListener('unhandledrejection', function(e) {
        console.error('Promesa rechazada capturada:', e);
        var box = document.getElementById('gas-error-box');
        if (box) {
          box.style.display = 'block';
          box.innerText = 'Error de conexión: ' + (e.reason && e.reason.message ? e.reason.message : (e.reason || 'Desconocido'));
        }
      });

      // Desempaquetado y arranque inmediato del bundle React
      try {
        var dataEl = document.getElementById('gas-app-data');
        if (!dataEl) {
          throw new Error('No se encontró el contenedor de datos (#gas-app-data).');
        }
        var b64 = dataEl.textContent.trim();
        var raw = atob(b64);
        var bytes = new Uint8Array(raw.length);
        for (var i = 0; i < raw.length; i++) {
          bytes[i] = raw.charCodeAt(i);
        }
        var jsCode = new TextDecoder('utf-8').decode(bytes);

        var s = document.createElement('script');
        s.type = 'text/javascript';
        s.text = jsCode;
        document.body.appendChild(s);
      } catch (err) {
        console.error('Error al inicializar interfaz:', err);
        var box = document.getElementById('gas-error-box');
        if (box) {
          box.style.display = 'block';
          box.innerText = 'Error al inicializar la interfaz: ' + (err.message || err);
        }
      }
    })();
  </script>
</body>
</html>`;

if (!fs.existsSync(GAS_DIR)) {
  fs.mkdirSync(GAS_DIR, { recursive: true });
}

const gasHtmlPath = path.join(GAS_DIR, 'index.html');
fs.writeFileSync(gasHtmlPath, cleanGasHtml, 'utf-8');

const finalSizeKB = (Buffer.byteLength(cleanGasHtml, 'utf-8') / 1024).toFixed(1);
console.log(`\n🎉 ¡Compilación lista! Archivo generado: gas/index.html (${finalSizeKB} KB)`);
console.log('📁 Carpeta para Google Apps Script lista en: ./gas');
