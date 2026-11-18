const { EC2Client, DescribeSubnetsCommand } = require("@aws-sdk/client-ec2");

const credentials = {
  accessKeyId: "AKIAWWVMR463UVG56AMD",
  secretAccessKey: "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",
};

const ec2 = new EC2Client({ region: "eu-north-1", credentials });

async function checkSubnets() {
  const res = await ec2.send(new DescribeSubnetsCommand({
    Filters: [{ Name: "vpc-id", Values: ["vpc-03b613e63d653fedf"] }]
  }));
  console.log("Subnets:", res.Subnets.map(s => ({
    id: s.SubnetId,
    az: s.AvailabilityZone,
    mapPublicIp: s.MapPublicIpOnLaunch,
  })));
}

checkSubnets();
