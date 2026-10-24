import "dotenv/config";
import { AmplifyClient, ListAppsCommand, ListBranchesCommand, CreateDomainAssociationCommand, GetDomainAssociationCommand } from "@aws-sdk/client-amplify";

const regions = ["us-east-1", "us-east-2", "us-west-2", "eu-north-1", "eu-central-1", "eu-west-1", "ap-south-1", "ap-southeast-1"];

const credentials = {
  accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
};

async function findApp() {
  for (const region of regions) {
    try {
      const client = new AmplifyClient({ region, credentials });
      const res = await client.send(new ListAppsCommand({}));
      if (res.apps && res.apps.length > 0) {
        console.log(`\n🎉 Found Amplify App in Region: ${region}`);
        console.log(res.apps.map(a => ({ appId: a.appId, name: a.name })));

        const targetApp = res.apps.find(a => a.appId === "d2lsyjqa5b981u" || a.name?.toLowerCase().includes("placeflow"));
        if (targetApp) {
          const appId = targetApp.appId!;
          console.log(`Connecting domain 'placeflow.in' on app ${appId} in ${region}...`);

          const branches = await client.send(new ListBranchesCommand({ appId }));
          const branchName = branches.branches?.[0]?.branchName || "main";

          try {
            await client.send(new CreateDomainAssociationCommand({
              appId,
              domainName: "placeflow.in",
              subDomainSettings: [
                { prefix: "", branchName },
                { prefix: "www", branchName },
              ],
            }));
            console.log("Domain association created!");
          } catch (e: any) {
            console.log("Domain association notice:", e.message);
          }

          const domainInfo = await client.send(new GetDomainAssociationCommand({
            appId,
            domainName: "placeflow.in",
          }));

          console.log("\n=================== GODADDY DNS CONFIGURATION ===================");
          console.log("Domain Status:", domainInfo.domainAssociation?.domainStatus);
          console.log("Certificate Verification Record:", domainInfo.domainAssociation?.certificateVerificationDNSRecord);
          console.log("Subdomains:", JSON.stringify(domainInfo.domainAssociation?.subDomains, null, 2));
          console.log("=================================================================\n");
          return;
        }
      }
    } catch (err: any) {
      // ignore
    }
  }
}

findApp().catch(console.error);
