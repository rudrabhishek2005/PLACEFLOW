import "dotenv/config";
import { AmplifyClient, ListAppsCommand } from "@aws-sdk/client-amplify";

const credentials = {
  accessKeyId: "AKIAWWVMR463Q4GOS5VX",
  secretAccessKey: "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",
};

const allAwsRegions = [
  "us-east-1", "us-east-2", "us-west-1", "us-west-2",
  "af-south-1", "ap-east-1", "ap-south-1", "ap-south-2",
  "ap-northeast-1", "ap-northeast-2", "ap-northeast-3",
  "ap-southeast-1", "ap-southeast-2", "ap-southeast-3", "ap-southeast-4",
  "ca-central-1", "ca-west-1",
  "eu-central-1", "eu-central-2", "eu-west-1", "eu-west-2", "eu-west-3",
  "eu-north-1", "eu-south-1", "eu-south-2",
  "il-central-1", "me-south-1", "me-central-1",
  "sa-east-1"
];

async function scan() {
  console.log("Scanning 29 AWS regions for Amplify apps...");
  for (const region of allAwsRegions) {
    try {
      const client = new AmplifyClient({ region, credentials });
      const res = await client.send(new ListAppsCommand({}));
      if (res.apps && res.apps.length > 0) {
        console.log(`\n=================== FOUND IN ${region} ===================`);
        for (const app of res.apps) {
          console.log(`App ID: ${app.appId}, Name: ${app.name}, DefaultDomain: ${app.defaultDomain}`);
        }
      }
    } catch (e: any) {
      // ignore region errors
    }
  }
  console.log("Scan complete.");
}

scan();
