const { EC2Client, GetConsoleOutputCommand } = require("@aws-sdk/client-ec2");

const credentials = {
  accessKeyId: "AKIAWWVMR463UVG56AMD",
  secretAccessKey: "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",
};

const ec2 = new EC2Client({ region: "eu-north-1", credentials });

async function checkConsole() {
  const res = await ec2.send(new GetConsoleOutputCommand({
    InstanceId: "i-09112456254f807ff",
    Latest: true,
  }));
  if (res.Output) {
    const log = Buffer.from(res.Output, "base64").toString("utf8");
    const lines = log.split("\n");
    const idx = lines.findIndex(l => l.includes("Failed to run module scripts_user"));
    if (idx !== -1) {
      console.log(lines.slice(Math.max(0, idx - 50), idx + 10).join("\n"));
    } else {
      console.log("Index not found, total lines:", lines.length);
    }
  }
}

checkConsole().catch(console.error);
