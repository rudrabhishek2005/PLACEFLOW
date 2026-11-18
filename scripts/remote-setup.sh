#!/bin/bash
set -e
cd /var/www/placeflow

echo "=========================================================="
echo "🚀 [1/6] Extracting source code..."
echo "=========================================================="
tar -xzf placeflow-upload.tar.gz
rm -f placeflow-upload.tar.gz

if [ -f "/tmp/middleware.ts" ]; then
    echo "Applying latest middleware updates..."
    cp /tmp/middleware.ts /var/www/placeflow/src/middleware.ts
fi

echo "=========================================================="
echo "⚙️ [2/6] Writing production environment..."
echo "=========================================================="
cat <<'EOF' > .env
DATABASE_URL="postgresql://postgres:PlaceFlowPass2026!@placeflow-db.cdwaqmu26ic9.eu-north-1.rds.amazonaws.com:5432/placeflow?sslmode=require"
NEXTAUTH_SECRET="placeflow-jwt-super-secret-key-2026-production"
JWT_SECRET="placeflow-jwt-super-secret-key-2026-production-entropy"
NEXTAUTH_URL="https://placeflow.in"
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER="rudrabhishekpalisetty233@gmail.com"
SMTP_PASS="ffqebjovnryfkyvh"
SMTP_FROM="PlaceFlow <noreply@placeflow.in>"
S3_REGION="eu-north-1"
S3_ACCESS_KEY_ID="AKIAWWVMR463UVG56AMD"
S3_SECRET_ACCESS_KEY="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"
S3_BUCKET_NAME="placeflow-storage"
NODE_ENV="production"
ENFORCE_HTTPS="false"
PORT="3000"
DB_POOL_MAX="50"
DB_POOL_TIMEOUT="20000"
EOF

echo "=========================================================="
echo "📦 [3/6] Installing dependencies..."
echo "=========================================================="
npm install --legacy-peer-deps

echo "=========================================================="
echo "🗄️ [4/6] Generating Prisma Client..."
echo "=========================================================="
npx prisma generate

echo "=========================================================="
echo "🏗️ [5/6] Building Next.js application..."
echo "=========================================================="
npm run build

echo "=========================================================="
echo "⚡ [6/6] Launching PM2 process..."
echo "=========================================================="
pm2 delete placeflow 2>/dev/null || true
pm2 start npm --name "placeflow" -- start
pm2 save
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u ubuntu --hp /home/ubuntu 2>/dev/null || pm2 startup || true

echo "=========================================================="
echo "🌐 Configuring Nginx reverse proxy..."
echo "=========================================================="
sudo tee /etc/nginx/sites-available/placeflow > /dev/null <<'EOF'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name placeflow.in www.placeflow.in _;

    client_max_body_size 50M;

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
EOF

sudo rm -f /etc/nginx/sites-enabled/default
sudo ln -sf /etc/nginx/sites-available/placeflow /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
sudo systemctl enable nginx

echo "=========================================================="
echo "🎉 DEPLOYMENT FINISHED AT $(date)"
echo "=========================================================="
