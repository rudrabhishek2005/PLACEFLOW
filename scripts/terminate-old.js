const { EC2Client, TerminateInstancesCommand } = require("@aws-sdk/client-ec2");

const credentials = {
  accessKeyId: "AKIAWWVMR463UVG56AMD",
  secretAccessKey: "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",
};

const ec2 = new EC2Client({ region: "eu-north-1", credentials });

async function term() {
  const res = await ec2.send(new TerminateInstancesCommand({
    InstanceIds: ["i-09112456254f807ff"],
  }));
  console.log("Terminated:", res.TerminatingInstances);
}

term().catch(console.error);
