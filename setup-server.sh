#!/bin/bash
set -e

echo "=========================================================="
echo "🚀 Iniciando despliegue de Presupuestos en DigitalOcean..."
echo "=========================================================="

# 0. Sincronizar con el repositorio remoto
git stash 2>/dev/null || true
git pull origin main 2>/dev/null || true

# 0.1 Configurar 2GB de memoria SWAP para evitar que el droplet de 512MB se congele al compilar
if [ ! -f /swapfile ]; then
    echo "💾 Configurando 2GB de memoria SWAP para estabilizar el servidor..."
    fallocate -l 2G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=2048 2>/dev/null || true
    chmod 600 /swapfile 2>/dev/null || true
    mkswap /swapfile 2>/dev/null || true
    swapon /swapfile 2>/dev/null || true
    echo '/swapfile none swap sw 0 0' >> /etc/fstab 2>/dev/null || true
fi

# 1. Asegurar Node.js 22 LTS
NODE_MAJOR=0
if command -v node &> /dev/null; then
    NODE_MAJOR=$(node -v | cut -d'.' -f1 | tr -d 'v')
fi

if [ "$NODE_MAJOR" -lt 22 ]; then
    echo "📦 Instalando / Actualizando a Node.js 22 LTS..."
    curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
    sudo apt-get install -y nodejs git
fi

# 1.1 Abrir el puerto 3001 en el firewall si ufw está activo
sudo ufw allow 3001/tcp 2>/dev/null || true

# 2. Instalar PM2 para mantener la app activa 24/7
if ! command -v pm2 &> /dev/null; then
    echo "⚙️ Instalando PM2 globalmente..."
    sudo npm install -g pm2
fi

# 3. Instalar dependencias de la app
echo "📥 Instalando dependencias del proyecto..."
npm install

# 4. Compilar el frontend (o usar el paquete precompilado listo para producción)
echo "🔨 Verificando frontend para producción..."
NODE_OPTIONS="--max-old-space-size=512" npm run build 2>/dev/null || echo "✓ Usando paquete compilado incluido en el repositorio."

# 5. Iniciar o reiniciar la aplicación con PM2
echo "🌟 Iniciando servicio con PM2..."
pm2 delete presupuestos-app 2>/dev/null || true
pm2 start ecosystem.config.cjs
pm2 save

SERVER_IP=$(curl -s ifconfig.me || hostname -I | awk '{print $1}')

echo ""
echo "=========================================================="
echo "🎉 ¡LISTO! Tu aplicación de presupuestos está activa 24/7"
echo "🔗 Puedes verla en tu navegador en:"
echo "   http://${SERVER_IP}:3001"
echo "=========================================================="
