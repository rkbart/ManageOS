import { randomBytes } from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createProject } from "../packages/generator/dist/index.js";

function run(command, args, cwd, env) {
  const result = spawnSync(command, args, {
    cwd,
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(
      `${command} ${args.join(" ")} failed with status ${result.status}`,
    );
}

async function freePort() {
  const server = createServer();
  await new Promise((resolve, reject) =>
    server.once("error", reject).listen(0, "127.0.0.1", resolve),
  );
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("Could not reserve a local test port.");
  const { port } = address;
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  return port;
}

async function verifyRuntime(directory, env) {
  const port = await freePort();
  const server = spawn(
    "npm",
    ["run", "start", "--", "--hostname", "127.0.0.1", "--port", String(port)],
    { cwd: directory, env, stdio: "ignore" },
  );
  try {
    const deadline = Date.now() + 60_000;
    let response;
    while (Date.now() < deadline) {
      if (server.exitCode !== null)
        throw new Error(
          `Generated Next.js server exited early (${server.exitCode}).`,
        );
      try {
        response = await fetch(`http://127.0.0.1:${port}/login`);
        if (response.ok) break;
      } catch {
        /* The server is still starting. */
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    if (!response?.ok)
      throw new Error(
        "Generated app did not serve its login page within 60 seconds.",
      );
    const page = await response.text();
    if (!page.includes("Sign in"))
      throw new Error("Generated login page did not render its sign-in form.");
    const dashboard = await fetch(`http://127.0.0.1:${port}/dashboard`, {
      redirect: "manual",
    });
    if (dashboard.status !== 307 && dashboard.status !== 308)
      throw new Error(
        `Unauthenticated dashboard request returned ${dashboard.status}, expected redirect to login.`,
      );
    if (!dashboard.headers.get("location")?.includes("/login"))
      throw new Error("Unauthenticated dashboard did not redirect to sign-in.");
  } finally {
    server.kill("SIGTERM");
    await new Promise((resolve) => {
      if (server.exitCode !== null) resolve();
      else {
        server.once("exit", () => resolve());
        setTimeout(() => {
          server.kill("SIGKILL");
          resolve();
        }, 5000).unref();
      }
    });
  }
}

async function main() {
  const root = await mkdtemp(path.join(os.tmpdir(), "manageos-build-check-"));
  try {
    for (const industry of ["gym", "salon"]) {
      const directory = await createProject({
        targetDir: path.join(root, industry),
        businessName:
          industry === "gym" ? "Build Check Gym" : "Build Check Salon",
        industry,
      });
      const env = {
        ...process.env,
        DATABASE_URL: "file:./dev.db",
        AUTH_SECRET: randomBytes(32).toString("base64url"),
        ADMIN_NAME: "Build Check Admin",
        ADMIN_EMAIL: `admin-${industry}@example.test`,
        ADMIN_PASSWORD: randomBytes(18).toString("base64url"),
        NEXT_TELEMETRY_DISABLED: "1",
      };
      await writeFile(
        path.join(directory, ".env"),
        `DATABASE_URL="${env.DATABASE_URL}"\nAUTH_SECRET="${env.AUTH_SECRET}"\nADMIN_NAME="${env.ADMIN_NAME}"\nADMIN_EMAIL="${env.ADMIN_EMAIL}"\nADMIN_PASSWORD="${env.ADMIN_PASSWORD}"\n`,
      );
      console.log(`Installing ${industry} dependencies…`);
      run("npm", ["install", "--no-audit", "--no-fund"], directory, env);
      console.log(`Migrating, seeding, and exercising ${industry} CRUD…`);
      run("npm", ["run", "db:setup"], directory, env);
      run("npm", ["run", "db:verify"], directory, env);
      console.log(`Building and starting ${industry} app…`);
      run("npm", ["run", "build"], directory, env);
      await verifyRuntime(directory, env);
      console.log(`${industry} generated app build and startup passed.`);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
