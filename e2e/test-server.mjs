// Starts an in-memory MongoDB, seeds the E2E test user and runs `next dev`
// against it. Used as Playwright's webServer command so E2E tests never touch
// the dev (or any real) database.
import { spawn } from "node:child_process";
import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";

import { MongoClient } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";

import {
  E2E_BASE_URL,
  E2E_DB_NAME,
  E2E_NEXTAUTH_SECRET,
  E2E_PORT,
  E2E_USER_EMAIL,
  E2E_USER_PASSWORD,
} from "./test-env.mjs";

const scrypt = promisify(scryptCallback);

// Same format as hashPassword() in src/lib/password.ts
async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scrypt(password.trim(), salt, 64);
  return `scrypt$${salt}$${derivedKey.toString("hex")}`;
}

async function seedTestUser(uri) {
  const client = await new MongoClient(uri).connect();
  try {
    const now = new Date();
    await client
      .db(E2E_DB_NAME)
      .collection("users")
      .insertOne({
        email: E2E_USER_EMAIL.toLowerCase(),
        passwordHash: await hashPassword(E2E_USER_PASSWORD),
        role: "user",
        emailVerified: true,
        verificationToken: null,
        resetToken: null,
        resetTokenExpiry: null,
        createdAt: now,
        updatedAt: now,
      });
  } finally {
    await client.close();
  }
}

const mongo = await MongoMemoryServer.create();
const mongoUri = mongo.getUri();
await seedTestUser(mongoUri);
console.log(`[e2e] In-memory MongoDB running at ${mongoUri} (db: ${E2E_DB_NAME})`);

const next = spawn("npx", ["next", "dev", "--port", String(E2E_PORT)], {
  stdio: "inherit",
  env: {
    ...process.env,
    // Explicitly override anything loaded from .env.local
    MONGODB_URI: mongoUri,
    MONGODB_DB_NAME: E2E_DB_NAME,
    NEXTAUTH_URL: E2E_BASE_URL,
    NEXTAUTH_SECRET: E2E_NEXTAUTH_SECRET,
    // Separate build dir so this can run while `npm run dev` is also running
    NEXT_DIST_DIR: ".next-e2e",
  },
});

let shuttingDown = false;
async function shutdown(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (next.exitCode === null) next.kill("SIGTERM");
  await mongo.stop();
  process.exit(code);
}

next.on("exit", (code) => shutdown(code ?? 0));
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
