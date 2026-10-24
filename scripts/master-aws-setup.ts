import "dotenv/config";
import { AmplifyClient, ListAppsCommand, CreateDomainAssociationCommand, GetDomainAssociationCommand, UpdateAppCommand } from "@aws-sdk/client-amplify";
import { EC2Client, DescribeSecurityGroupsCommand, AuthorizeSecurityGroupIngressCommand } from "@aws-sdk/client-ec2";
import { RDSClient, DescribeDBInstancesCommand } from "@aws-sdk/client-rds";

const region = "ap-south-1";
const credentials = {
  accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
};

const amplify = new AmplifyClient({ region, credentials });
const ec2 = new EC2Client({ region, credentials });
const rds = new RDSClient({ region, credentials });

async function runMasterSetup() {
  console.log("================ STARTING AWS MASTER AUTOMATION ================");

  // 1. RDS SECURITY GROUP VERIFICATION & INGRESS RULE FIX
  console.log("\n[1/3] Checking RDS Database Security Groups in ap-south-1...");
  try {
    const dbs = await rds.send(new DescribeDBInstancesCommand({}));
    const targetDb = dbs.DBInstances?.find(d => d.DBInstanceIdentifier === "placeflow-db") || dbs.DBInstances?.[0];

    if (targetDb) {
      console.log(`Found DB: ${targetDb.DBInstanceIdentifier}, Endpoint: ${targetDb.Endpoint?.Address}`);
      const sgIds = targetDb.VpcSecurityGroups?.map(s => s.VpcSecurityGroupId).filter(Boolean) as string[];
      console.log("Attached Security Groups:", sgIds);

      for (const sgId of sgIds) {
        try {
          const sgs = await ec2.send(new DescribeSecurityGroupsCommand({ GroupIds: [sgId] }));
          const currentSg = sgs.SecurityGroups?.[0];
          const hasPostgresOpen = currentSg?.IpPermissions?.some(p => 
            (p.FromPort === 5432 || p.IpProtocol === "-1") &&
            p.IpRanges?.some(r => r.CidrIp === "0.0.0.0/0")
          );

          if (hasPostgresOpen) {
            console.log(`✅ Security Group ${sgId} already allows PostgreSQL (5432) from 0.0.0.0/0`);
          } else {
            console.log(`Opening PostgreSQL (5432) on Security Group ${sgId} to 0.0.0.0/0...`);
            await ec2.send(new AuthorizeSecurityGroupIngressCommand({
              GroupId: sgId,
              IpPermissions: [
                {
                  IpProtocol: "tcp",
                  FromPort: 5432,
                  ToPort: 5432,
                  IpRanges: [{ CidrIp: "0.0.0.0/0", Description: "Allow PlaceFlow App and Lambda Ingress" }],
                },
              ],
            }));
            console.log(`✅ Successfully opened Port 5432 on ${sgId}!`);
          }
        } catch (sgErr: any) {
          if (sgErr.name === "InvalidPermission.Duplicate") {
            console.log(`✅ Rule already active on ${sgId}.`);
          } else {
            console.warn(`SG Check notice for ${sgId}:`, sgErr.message);
          }
        }
      }
    }
  } catch (err: any) {
    console.error("RDS/EC2 check error:", err.message);
  }

  // 2. AWS AMPLIFY DOMAIN ASSOCIATION SETUP
  console.log("\n[2/3] Setting up Custom Domain (placeflow.in) in AWS Amplify...");
  let appId = "d2lsyjqa5b981u";
  try {
    const appsRes = await amplify.send(new ListAppsCommand({}));
    const foundApp = appsRes.apps?.find(a => a.name?.toLowerCase().includes("placeflow") || a.appId === appId);
    if (foundApp?.appId) {
      appId = foundApp.appId;
      console.log(`Found Amplify App: ${foundApp.name} (${appId})`);
    }

    try {
      console.log(`Creating domain association for 'placeflow.in' on app ${appId}...`);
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
      console.log("Domain association status:", createRes.domainAssociation?.domainStatus);
    } catch (createErr: any) {
      console.log("Domain association note:", createErr.message);
    }

    // Fetch Details & DNS Records
    const domainDetails = await amplify.send(new GetDomainAssociationCommand({
      appId,
      domainName: "placeflow.in",
    }));

    console.log("\n[3/3] ================= FINAL GODADDY DNS RECORDS =================");
    console.log("Domain Status:", domainDetails.domainAssociation?.domainStatus);
    console.log("Certificate Verification Record:", domainDetails.domainAssociation?.certificateVerificationDNSRecord);
    console.log("Subdomain Routing:", JSON.stringify(domainDetails.domainAssociation?.subDomains, null, 2));
    console.log("===================================================================\n");

  } catch (err: any) {
    console.error("Amplify Error:", err.message);
  }
}

runMasterSetup();
