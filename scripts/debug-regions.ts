import "dotenv/config";
import { AmplifyClient, ListAppsCommand } from "@aws-sdk/client-amplify";

const regions = [
  "us-east-1", "us-east-2", "us-west-1", "us-west-2",
  "eu-north-1", "eu-central-1", "eu-west-1", "eu-west-2", "eu-west-3",
  "ap-south-1", "ap-southeast-1", "ap-southeast-2", "ap-northeast-1", "ap-northeast-2",
  "ca-central-1", "sa-east-1"
];

const credentials = {
  accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
};

async function checkAll() {
  for (const region of regions) {
    try {
      const client = new AmplifyClient({ region, credentials });
      const res = await client.send(new ListAppsCommand({}));
      console.log(`[${region}] apps count:`, res.apps?.length || 0);
      if (res.apps && res.apps.length > 0) {
        console.log(`Found in ${region}:`, res.apps.map(a => ({ appId: a.appId, name: a.name })));
      }
    } catch (e: any) {
      console.log(`[${region}] error:`, e.name, e.message);
    }
  }
}

checkAll();
