# 📊 Presupuesto Inteligente en Google Apps Script & Google Sheets

Esta aplicación corre de forma nativa en **Google Drive** mediante **Google Apps Script** (Web App) y utiliza **Google Sheets** como base de datos en tiempo real.

---

## 🚀 Acceso Rápido al Proyecto Desplegado

- **Editor del Script en Google Apps Script**:  
  [https://script.google.com/d/10IesXttw1mJ7avigWGQFoB3neQV5KCBpDaB_AcjvjKMxpH6Kgp6sH_II/edit](https://script.google.com/d/10IesXttw1mJ7avigWGQFoB3neQV5KCBpDaB_AcjvjKMxpH6Kgp6sH_II/edit)

- **URL de la Aplicación Web (Web App)**:  
  [https://script.google.com/macros/s/AKfycbzF8ZKYXQR-rcmbUOHsYNBgazaFtdJPOOI0rIhMw_fBTS3FVsX4cLbyIOXI-gKO9Z7e/exec](https://script.google.com/macros/s/AKfycbzF8ZKYXQR-rcmbUOHsYNBgazaFtdJPOOI0rIhMw_fBTS3FVsX4cLbyIOXI-gKO9Z7e/exec)

*(La primera vez que abras el enlace en tu navegador, Google te solicitará autorizar los permisos de tu cuenta para leer la hoja de cálculo y acceder a la Web App).*

---

## 🗄️ Base de Datos en Google Sheets

El sistema gestiona automáticamente una hoja de cálculo llamada **`Presupuestos DB`** en tu unidad de Google Drive con las siguientes pestañas:

1. **`Presupuestos`** (Verde esmeralda):  
   Almacena cada presupuesto mensual o dinámico, su configuración, categorías anidadas, partidas, naturaleza del gasto (esencial, no esencial, ahorro) e importes presupuestados.

2. **`Gastos`** (Índigo):  
   Historial completo de cada gasto y comprobante registrado, con comercio, monto, moneda (CRC/USD), fecha, presupuesto y subcategoría asignada.

3. **`Reglas`** (Celeste):  
   Reglas de auto-clasificación por palabras clave de comercios (ej: "automercado", "uber", "gasolinera").

4. **`Usuarios`** (Ámbar):  
   Cuentas de usuario, roles de familia, enlaces de perfil y preferencias estéticas.

5. **`Configuracion`** (Pizarra):  
   Ajustes del sistema (tipo de cambio USD/CRC, presupuesto activo por usuario, tokens de Atajos de iOS).

> **Nota:** Si prefieres vincular una hoja de cálculo existente específica, simplemente abre `gas/SheetsDB.gs` y asigna su ID en la constante:
> ```javascript
> const MANUAL_SPREADSHEET_ID = "tu_id_de_hoja_aqui";
> ```

---

## 🛠️ Comandos de Desarrollo y Despliegue

Desde la raíz del proyecto puedes utilizar los siguientes comandos:

- **Compilar para Apps Script:**
  ```bash
  npm run build:gas
  ```
  *Compila React con Vite y embebe todo el JavaScript y CSS en un único archivo `gas/index.html` compatible con `HtmlService`.*

- **Compilar y Desplegar automáticamente con Clasp:**
  ```bash
  npm run deploy:gas
  ```
  *Ejecuta la compilación, sube los archivos a Apps Script y genera una nueva versión desplegada en segundos.*

- **Desarrollo local tradicional (con servidor Node.js/Express):**
  ```bash
  npm run dev
  ```

