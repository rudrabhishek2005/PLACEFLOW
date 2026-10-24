import "dotenv/config";
import { AmplifyClient, GetAppCommand, CreateDomainAssociationCommand, GetDomainAssociationCommand } from "@aws-sdk/client-amplify";

const credentials = {
  accessKeyId: "AKIAWWVMR463Q4GOS5VX",
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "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",
};

const regions = ["ap-south-1", "us-east-1", "us-east-2", "eu-north-1", "eu-west-1", "ap-southeast-1"];

async function check() {
  for (const region of regions) {
    try {
      const client = new AmplifyClient({ region, credentials });
      const res = await client.send(new GetAppCommand({ appId: "d2lsyjqa5b981u" }));
      console.log(`\n🎉 MATCH! App d2lsyjqa5b981u found in region: ${region}`);
      console.log("App Details:", { name: res.app?.name, defaultDomain: res.app?.defaultDomain });

      console.log("Creating domain association for 'placeflow.in'...");
      try {
        await client.send(new CreateDomainAssociationCommand({
          appId: "d2lsyjqa5b981u",
          domainName: "placeflow.in",
          subDomainSettings: [
            { prefix: "", branchName: "main" },
            { prefix: "www", branchName: "main" },
          ],
        }));
        console.log("Domain association command sent successfully!");
      } catch (e: any) {
        console.log("Domain association info:", e.message);
      }

      const domain = await client.send(new GetDomainAssociationCommand({
        appId: "d2lsyjqa5b981u",
        domainName: "placeflow.in",
      }));

      console.log("\n=================== GODADDY DNS CONFIGURATION ===================");
      console.log("Domain Status:", domain.domainAssociation?.domainStatus);
      console.log("Certificate Verification Record:\n", domain.domainAssociation?.certificateVerificationDNSRecord);
      console.log("Subdomains:\n", JSON.stringify(domain.domainAssociation?.subDomains, null, 2));
      console.log("=================================================================\n");
      return;
    } catch (err: any) {
      // ignore
    }
  }
}

check();
