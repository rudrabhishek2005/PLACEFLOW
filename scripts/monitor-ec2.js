const http = require("http");

const ip = "13.60.14.123";

async function waitForNextJs() {
  console.log(`Waiting for Next.js build & PM2 startup to link to Nginx on http://${ip} ...`);
  for (let i = 1; i <= 30; i++) {
    await new Promise((r) => setTimeout(r, 10000));
    try {
      const res = await new Promise((resolve, reject) => {
        const req = http.get(`http://${ip}/login`, { timeout: 5000 }, (res) => {
          resolve(res);
        });
        req.on("error", reject);
        req.on("timeout", () => {
          req.destroy();
          reject(new Error("Timeout"));
        });
      });

      const poweredBy = res.headers["x-powered-by"] || "";
      console.log(`  [Check ${i}/30] /login status: ${res.statusCode}, X-Powered-By: "${poweredBy}"`);
      if (res.statusCode === 200 && (poweredBy.includes("Next.js") || res.headers["content-type"]?.includes("text/html"))) {
        console.log(`\n🎉 NEXT.JS IS FULLY LIVE & SERVING ON http://${ip} !`);
        return;
      }
    } catch (err) {
      console.log(`  [Check ${i}/30] Next.js is still compiling... (${err.message})`);
    }
  }
}

waitForNextJs();
