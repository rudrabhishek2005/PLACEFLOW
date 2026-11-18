const {
  EC2Client,
  DescribeVpcsCommand,
  DescribeSubnetsCommand,
  DescribeSecurityGroupsCommand,
  CreateSecurityGroupCommand,
  AuthorizeSecurityGroupIngressCommand,
  RunInstancesCommand,
  DescribeInstancesCommand,
  DescribeImagesCommand,
} = require("@aws-sdk/client-ec2");

const credentials = {
  accessKeyId: "AKIAWWVMR463UVG56AMD",
  secretAccessKey: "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",
};

const region = "eu-north-1";
const ec2 = new EC2Client({ region, credentials });

async function verifyAuth() {
  console.log("Verifying credentials in region:", region);
  try {
    const vpcs = await ec2.send(new DescribeVpcsCommand({}));
    console.log("✅ Credentials valid! Found VPCs:", vpcs.Vpcs?.map(v => ({ id: v.VpcId, isDefault: v.IsDefault })));
    return vpcs.Vpcs?.[0]?.VpcId;
  } catch (err) {
    console.error("Auth error:", err.message);
    return null;
  }
}

verifyAuth();
