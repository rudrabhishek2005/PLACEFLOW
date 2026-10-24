import "dotenv/config";
import { IAMClient, ListAttachedUserPoliciesCommand } from "@aws-sdk/client-iam";

const iam = new IAMClient({
  region: "us-east-1",
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
  },
});

async function checkIam() {
  try {
    const res = await iam.send(new ListAttachedUserPoliciesCommand({ UserName: "placeflow-app-s3-user" }));
    console.log("Attached policies for placeflow-app-s3-user:", res.AttachedPolicies);
  } catch (err: any) {
    console.log("IAM check note:", err.message);
  }
}

checkIam();
