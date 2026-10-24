import "dotenv/config";
import { AmplifyClient, GetAppCommand } from "@aws-sdk/client-amplify";

const credentials = {
  accessKeyId: "AKIAWWVMR463Q4GOS5VX",
  secretAccessKey: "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",
};

async function testOne() {
  const client = new AmplifyClient({ region: "ap-south-1", credentials });
  try {
    const res = await client.send(new GetAppCommand({ appId: "d2lsyjqa5b981u" }));
    console.log("Response:", res);
  } catch (err: any) {
    console.log("Error in ap-south-1:", err.name, err.message);
  }
}

testOne();
