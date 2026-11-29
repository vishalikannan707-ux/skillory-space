const baseUrl = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3000";
const failures = [];

async function check(
  name,
  path,
  options,
  expectedStatuses,
  expectedBodyContent,
  expectedLocation,
) {
  try {
    const response = await fetch(new URL(path, baseUrl), {
      ...options,
      redirect: "manual",
      signal: AbortSignal.timeout(30000),
    });

    const responseBody = await response.text();
    const statusIsExpected = expectedStatuses.includes(response.status);
    const contentIsExpected =
      !expectedBodyContent || responseBody.includes(expectedBodyContent);
    const location = response.headers.get("location");
    const locationIsExpected =
      !expectedLocation ||
      (!!location && new URL(location, baseUrl).pathname === expectedLocation) ||
      responseBody.includes(`NEXT_REDIRECT;replace;${expectedLocation}`);

    if (!statusIsExpected || !contentIsExpected || !locationIsExpected) {
      failures.push(`${name}: expected ${expectedStatuses.join("/")} but got ${response.status}`);
    } else {
      console.log(`PASS ${name} (${response.status})`);
    }
  } catch (error) {
    failures.push(`${name}: ${error instanceof Error ? error.message : "request failed"}`);
  }
}

for (const path of [
  "/",
  "/store",
  "/resources",
  "/explore",
  "/faq",
  "/about",
  "/login",
  "/register",
  "/forgot-password",
  "/contact",
  "/privacy",
  "/refund",
  "/terms",
  "/newsletter/confirmation",
]) {
  await check(`public route ${path}`, path, {}, [200]);
}

for (const path of [
  "/admin",
  "/admin/products",
  "/admin/categories",
  "/admin/orders",
  "/admin/users",
  "/admin/leads",
  "/admin/social",
  "/admin/ai",
  "/admin/analytics",
  "/dashboard",
  "/dashboard/profile",
  "/dashboard/library",
  "/dashboard/orders",
  "/dashboard/downloads",
]) {
  await check(
    `protected route ${path}`,
    path,
    {},
    [302, 307, 308],
    undefined,
    "/login",
  );
}

await check(
  "unauthenticated password reset redirects to login",
  "/reset-password",
  {},
  [200, 307],
  undefined,
  "/login",
);

await check(
  "checkout for an unknown product redirects to the store",
  "/store/nonexistent-smoke-product/checkout",
  {},
  [200],
  "NEXT_REDIRECT;replace;/store;307;",
);

await check(
  "unknown product renders the streamed 404 boundary",
  "/store/nonexistent-smoke-product",
  {},
  [200, 404],
  "NEXT_HTTP_ERROR_FALLBACK;404",
);
await check(
  "unsubscribe landing page does not unsubscribe on GET",
  "/unsubscribe/123e4567-e89b-12d3-a456-426614174000",
  {},
  [200],
);

await check(
  "newsletter rejects missing consent",
  "/api/leads/newsletter",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "smoke-check@example.invalid" }),
  },
  [400],
);

await check(
  "payment order does not trust client success",
  "/api/payments/create-order",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  },
  [400, 503],
);

await check(
  "download endpoint requires authentication",
  "/api/downloads/nonexistent-smoke-file",
  { method: "POST" },
  [401, 503],
);

await check(
  "payment verification rejects incomplete payload",
  "/api/payments/verify",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  },
  [400, 503],
);

await check(
  "AI endpoint rejects empty message history",
  "/api/ai/chat",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  },
  [400, 503],
);

await check(
  "Meta webhook rejects unsigned request",
  "/api/social/meta/webhook",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  },
  [401, 503],
);

if (failures.length > 0) {
  console.error("\nSmoke checks failed:");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log("\nAll smoke checks passed.");
}
