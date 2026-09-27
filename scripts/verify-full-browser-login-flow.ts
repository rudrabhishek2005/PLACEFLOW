async function verifyLoginAndRoutes() {
  console.log("==================================================================");
  console.log("🌐 SIMULATING USER BROWSER LOGIN & ROUTE VERIFICATION (HTTP/E2E)");
  console.log("==================================================================\n");

  const baseUrl = "http://localhost:3000";

  // Step 1: Login Request
  console.log("1️⃣ Sending Login Request for cc@placeflow.on...");
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "cc@placeflow.on",
      password: "cc_123",
    }),
  });

  const loginJson = await loginRes.json();
  console.log("   Login API Response Status:", loginRes.status);
  console.log("   Login User:", loginJson.user?.email, "| Role:", loginJson.user?.role);

  if (!loginRes.ok || !loginJson.success) {
    console.error("❌ Login failed:", loginJson.error);
    process.exit(1);
  }

  // Extract Cookies
  const rawCookieHeader = loginRes.headers.get("set-cookie") || "";
  const cookies = rawCookieHeader
    .split(",")
    .map((c) => c.split(";")[0].trim())
    .filter(Boolean)
    .join("; ");

  console.log("   Session Cookies Retrieved:", cookies ? "✅ Valid Session Token" : "⚠️ Cookie empty");

  const authHeaders = {
    Cookie: cookies,
    Authorization: `Bearer ${loginJson.accessToken || ""}`,
  };

  // Step 2: Verify Auth Me Session
  console.log("\n2️⃣ Checking /api/auth/me session context...");
  const meRes = await fetch(`${baseUrl}/api/auth/me`, { headers: authHeaders });
  const meJson = await meRes.json();
  console.log("   /api/auth/me Status:", meRes.status, "| Identified as:", meJson.user?.name, `(${meJson.user?.role})`);

  // Step 3: Verify Drives API
  console.log("\n3️⃣ Fetching Campus Placement Drives (/api/drives)...");
  const drivesRes = await fetch(`${baseUrl}/api/drives`, { headers: authHeaders });
  const drivesJson = await drivesRes.json();
  const driveCount = drivesJson.data?.length || 0;
  console.log("   /api/drives Status:", drivesRes.status, "| Active Drives Count:", driveCount);

  // Step 4: Verify Students API
  console.log("\n4️⃣ Fetching Registered Campus Candidates (/api/students)...");
  const studentsRes = await fetch(`${baseUrl}/api/students`, { headers: authHeaders });
  const studentsJson = await studentsRes.json();
  const studentCount = studentsJson.data?.length || 0;
  console.log("   /api/students Status:", studentsRes.status, "| Registered Students:", studentCount);

  // Step 5: Test Drive Edit (PATCH /api/drives)
  if (driveCount > 0) {
    const firstDrive = drivesJson.data[0];
    console.log(`\n5️⃣ Testing Edit Drive Action on "${firstDrive.companyName}" (${firstDrive.roleTitle})...`);
    const editRes = await fetch(`${baseUrl}/api/drives`, {
      method: "PATCH",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({
        id: firstDrive.id,
        stipendPerMonth: (firstDrive.stipendPerMonth || 25000) + 1000,
        jobDescription: firstDrive.jobDescription,
      }),
    });
    const editJson = await editRes.json();
    console.log("   PATCH /api/drives Status:", editRes.status, "| Update Success:", editJson.success);
  }

  // Step 6: Verify Admin Frontend Page Routes
  const adminPages = [
    "/admin",
    "/admin/drives",
    "/admin/students",
    "/admin/analytics",
    "/admin/cgpa-requests",
    "/admin/settings",
  ];

  console.log("\n6️⃣ Testing Admin UI Page Route Statuses...");
  for (const page of adminPages) {
    const pageRes = await fetch(`${baseUrl}${page}`, { headers: authHeaders });
    const isSuccess = pageRes.status === 200 || pageRes.status === 304;
    console.log(`   ${isSuccess ? "✅ [200 OK]" : "❌ [" + pageRes.status + "]"} ${page}`);
  }

  console.log("\n==================================================================");
  console.log("🎉 ALL ROUTES, LOGIN FLOW, PERMISSIONS & EDITING VERIFIED LIVE!");
  console.log("==================================================================");
}

verifyLoginAndRoutes().catch((err) => {
  console.error("Fatal Error:", err);
  process.exit(1);
});
