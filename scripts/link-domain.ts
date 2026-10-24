import "dotenv/config";
import { AmplifyClient, ListBranchesCommand, CreateDomainAssociationCommand, GetDomainAssociationCommand, ListAppsCommand } from "@aws-sdk/client-amplify";

const amplify = new AmplifyClient({
  region: "ap-south-1",
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
  },
});

async function run() {
  const apps = await amplify.send(new ListAppsCommand({}));
  console.log("Apps in ap-south-1:", apps.apps?.map(a => ({ id: a.appId, name: a.name })));

  const appId = "d2lsyjqa5b981u";
  const branches = await amplify.send(new ListBranchesCommand({ appId }));
  console.log("Branches for app:", branches.branches?.map(b => b.branchName));

  const branchName = branches.branches?.[0]?.branchName || "main";
  console.log(`Using branch: '${branchName}' for domain association...`);

  try {
    const res = await amplify.send(new CreateDomainAssociationCommand({
      appId,
      domainName: "placeflow.in",
      subDomainSettings: [
        {
          prefix: "",
          branchName,
        },
        {
          prefix: "www",
          branchName,
        },
      ],
    }));
    console.log("CreateDomainAssociation result:", res.domainAssociation?.domainStatus);
  } catch (err: any) {
    console.log("Domain association status notice:", err.message);
  }

  const domain = await amplify.send(new GetDomainAssociationCommand({
    appId,
    domainName: "placeflow.in",
  }));

  console.log("\n=================== GODADDY DNS CONFIGURATION ===================");
  console.log("Domain Status:", domain.domainAssociation?.domainStatus);
  console.log("Certificate Verification Record:", domain.domainAssociation?.certificateVerificationDNSRecord);
  console.log("Subdomains:", JSON.stringify(domain.domainAssociation?.subDomains, null, 2));
  console.log("=================================================================\n");
}

run().catch(console.error);
