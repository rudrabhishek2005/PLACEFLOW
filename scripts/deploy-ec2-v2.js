const fs = require("fs");
const path = require("path");
const {
  EC2Client,
  CreateKeyPairCommand,
  DeleteKeyPairCommand,
  AuthorizeSecurityGroupIngressCommand,
  RunInstancesCommand,
  DescribeInstancesCommand,
} = require("@aws-sdk/client-ec2");

const credentials = {
  accessKeyId: "AKIAWWVMR463UVG56AMD",
  secretAccessKey: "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",
};

const region = "eu-north-1";
const ec2 = new EC2Client({ region, credentials });

const userDataScript = `#!/bin/bash
exec > /var/log/user-data.log 2>&1

echo "================ PLACEFLOW BOOTSTRAP ================"
date

# 1. Configure swap (4GB) to guarantee zero OOM
fallocate -l 4G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=4096
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab

# 2. Disable needrestart prompts
mkdir -p /etc/needrestart
cat <<'EOF' > /etc/needrestart/needrestart.conf
$nrconf{restart} = 'a';
EOF
export DEBIAN_FRONTEND=noninteractive

# 3. Update and install dependencies
apt-get update -y
apt-get install -y curl git nginx build-essential

# 4. Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# 5. Install PM2
npm install -g pm2

# 6. Clone repo
mkdir -p /var/www
cd /var/www
rm -rf placeflow
git clone https://github.com/rudrabhishek2005/PLACEFLOW.git placeflow
cd /var/www/placeflow

# 7. Configure production environment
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
PORT="3000"
DB_POOL_MAX="50"
DB_POOL_TIMEOUT="20000"
EOF

# 8. Install & Build
npm install --legacy-peer-deps
npx prisma generate
npm run build

# 9. Start with PM2
pm2 start npm --name "placeflow" -- start
pm2 save
pm2 startup systemd -u root --hp /root

# 10. Configure Nginx
cat <<'EOF' > /etc/nginx/sites-available/placeflow
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name placeflow.in www.placeflow.in _;

    client_max_body_size 50M;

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
    }
}
EOF

rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/placeflow /etc/nginx/sites-enabled/
nginx -t && systemctl restart nginx
systemctl enable nginx

echo "ALL DONE SUCCESSFULLY AT $(date)"
`;

async function deploy() {
  console.log("==========================================================");
  console.log("🚀 STARTING ROBUST EC2 DEPLOYMENT IN eu-north-1");
  console.log("==========================================================");

  const securityGroupId = "sg-0a35f111b5c38f565";
  const subnetId = "subnet-0e6f83f5232dd76d6"; // eu-north-1a
  const amiId = "ami-084df9e6ad4622caf"; // Ubuntu 24.04 LTS amd64
  const keyName = "placeflow-key-2026";

  // 1. Create or recreate KeyPair for SSH access
  console.log("\n[1/3] Generating SSH KeyPair...");
  try {
    await ec2.send(new DeleteKeyPairCommand({ KeyName: keyName }));
  } catch {}

  const keyRes = await ec2.send(new CreateKeyPairCommand({ KeyName: keyName, KeyType: "rsa" }));
  const keyPath = path.join(__dirname, "placeflow-key.pem");
  fs.writeFileSync(keyPath, keyRes.KeyMaterial, { mode: 0o600 });
  console.log(`  ✅ SSH Private Key saved to: ${keyPath}`);

  // 2. Launch t3.small EC2 Instance with UserData
  console.log("\n[2/3] Launching t3.small EC2 Instance with 4GB Swap + Auto Bootstrap...");
  const base64UserData = Buffer.from(userDataScript).toString("base64");

  const runRes = await ec2.send(
    new RunInstancesCommand({
      ImageId: amiId,
      InstanceType: "t3.small",
      MinCount: 1,
      MaxCount: 1,
      KeyName: keyName,
      SubnetId: subnetId,
      SecurityGroupIds: [securityGroupId],
      UserData: base64UserData,
      BlockDeviceMappings: [
        {
          DeviceName: "/dev/sda1",
          Ebs: {
            VolumeSize: 30,
            VolumeType: "gp3",
            DeleteOnTermination: true,
          },
        },
      ],
      TagSpecifications: [
        {
          ResourceType: "instance",
          Tags: [
            { Key: "Name", Value: "PlaceFlow-Live-Server" },
            { Key: "Project", Value: "PlaceFlow" },
          ],
        },
      ],
    })
  );

  const instanceId = runRes.Instances[0].InstanceId;
  console.log(`  ✅ Instance launched! Instance ID: ${instanceId}`);

  // 3. Wait for Public IP
  console.log("\n[3/3] Waiting for Public IP allocation...");
  let publicIp = null;
  for (let attempt = 1; attempt <= 20; attempt++) {
    await new Promise((r) => setTimeout(r, 5000));
    const desc = await ec2.send(
      new DescribeInstancesCommand({
        InstanceIds: [instanceId],
      })
    );
    const inst = desc.Reservations[0].Instances[0];
    const state = inst.State.Name;
    publicIp = inst.PublicIpAddress;

    console.log(`  Attempt ${attempt}/20: State = "${state}", Public IP = ${publicIp || "pending..."}`);
    if (state === "running" && publicIp) {
      break;
    }
  }

  console.log("\n==========================================================");
  console.log("🎉 EC2 INSTANCE IS ONLINE!");
  console.log(`🌐 Public IPv4 Address: ${publicIp}`);
  console.log(`🆔 Instance ID: ${instanceId}`);
  console.log(`🌍 Region: ${region}`);
  console.log("==========================================================");

  console.log("\nDNS Configuration for GoDaddy:");
  console.log(`Type: A`);
  console.log(`Name: @`);
  console.log(`Value: ${publicIp}`);
  console.log(`TTL: 1/2 Hour`);
  console.log("----------------------------------------------------------\n");
}

deploy().catch(console.error);
