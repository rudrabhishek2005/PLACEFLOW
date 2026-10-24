import "dotenv/config";
import { AmplifyClient, ListAppsCommand, CreateDomainAssociationCommand, GetDomainAssociationCommand } from "@aws-sdk/client-amplify";

const amplify = new AmplifyClient({
  region: "ap-south-1",
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
  },
});

async function main() {
  console.log("Checking AWS Amplify apps in ap-south-1...");
  try {
    const appsRes = await amplify.send(new ListAppsCommand({}));
    console.log("Found Amplify Apps:", appsRes.apps?.map(a => ({ appId: a.appId, name: a.name })));

    const placeflowApp = appsRes.apps?.find(a => a.name?.toLowerCase().includes("placeflow") || a.appId === "d2lsyjqa5b981u") || appsRes.apps?.[0];

    if (!placeflowApp || !placeflowApp.appId) {
      console.log("No Amplify app found in ap-south-1. Checking us-east-1...");
      return;
    }

    const appId = placeflowApp.appId;
    console.log(`Setting up domain 'placeflow.in' for App ID: ${appId}...`);

    try {
      const createRes = await amplify.send(new CreateDomainAssociationCommand({
        appId,
        domainName: "placeflow.in",
        subDomainSettings: [
          {
            prefix: "",
            branchName: "main",
          },
          {
            prefix: "www",
            branchName: "main",
          },
        ],
      }));
      console.log("Domain Association created:", createRes.domainAssociation?.domainStatus);
    } catch (err: any) {
      console.log("Domain association request notice:", err.message);
    }

    const domainRes = await amplify.send(new GetDomainAssociationCommand({
      appId,
      domainName: "placeflow.in",
    }));

    console.log("\n================ DNS RECORDS FOR GODADDY ================");
    console.log("Domain Status:", domainRes.domainAssociation?.domainStatus);
    console.log("Certificate Verification DNSRecord:", domainRes.domainAssociation?.certificateVerificationDNSRecord);
    console.log("Subdomains:", JSON.stringify(domainRes.domainAssociation?.subDomains, null, 2));
    console.log("=========================================================\n");

  } catch (err: any) {
    console.error("Amplify Error:", err.message);
  }
}

main();
