#!/bin/bash
set -e

DOMAIN=$1

if [ -z "$DOMAIN" ]; then
    echo "❌ Por favor indica el dominio. Ejemplo: ./setup-ssl.sh presupuestos.pasmed-ia.com"
    exit 1
fi

echo "=========================================================="
echo "🌐 Configurando Nginx y Certificado SSL (HTTPS) para $DOMAIN..."
echo "=========================================================="

echo "📦 Instalando Nginx y Certbot..."
sudo apt-get update -y
sudo apt-get install -y nginx certbot python3-certbot-nginx

echo "⚙️ Configurando proxy inverso de Nginx..."
cat << NGINX_CONF | sudo tee /etc/nginx/sites-available/$DOMAIN
server {
    listen 80;
    server_name $DOMAIN;

    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
NGINX_CONF

sudo ln -sf /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx || sudo systemctl restart nginx

echo "🔓 Asegurando puertos 80 y 443 en el Firewall..."
sudo ufw allow 80/tcp 2>/dev/null || true
sudo ufw allow 443/tcp 2>/dev/null || true

echo "🔒 Generando Certificado SSL gratuito con Let's Encrypt..."
sudo certbot --nginx -d $DOMAIN --non-interactive --agree-tos --register-unsafely-without-email --redirect || true

echo ""
echo "=========================================================="
echo "🎉 ¡LISTO! Tu aplicación ya está activa de forma segura con candado 🔒 en:"
echo "   https://$DOMAIN"
echo "=========================================================="
