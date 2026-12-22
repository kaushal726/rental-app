#!/usr/bin/env node
/* Publishes apps-script/ to the live Apps Script project from GitHub Actions, keeping the same
 * web app URL.
 *
 *   1. Skips (exit 0) when the backend source and this configuration are what is already
 *      deployed: the deployment's description carries a short hash of them.
 *   2. Pulls the project's current manifest (appsscript.json) and pushes the repo's .gs files
 *      next to it, so scopes, web app access and everything else in the manifest stay as set.
 *      Script properties (the access key) live in the project, not in the files: untouched.
 *   3. Creates a new version and moves the EXISTING deployment to it (same deployment ID).
 *
 * Credentials: CLASPRC_JSON (a clasp login file) comes from a GitHub secret. It is written to a
 * private temp file, never printed, never passed on to child processes, and deleted at the end.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** The only clasp version used; change it here (and read its release notes) to upgrade. */
export const CLASP_VERSION = "3.4.1";
const MARKER_LENGTH = 16;
const REQUIRED = ["APPS_SCRIPT_ID", "APPS_SCRIPT_DEPLOYMENT_ID", "CLASPRC_JSON"];

/** Which required settings are missing, by name. */
export const missingSettings = (env) => REQUIRED.filter((name) => !String(env[name] ?? "").trim());

/** A short fingerprint of what gets deployed: the backend files and the deploy configuration. */
export function sourceHash(files, settings) {
  const hash = createHash("sha256");
  for (const [name, content] of [...files].sort(([a], [b]) => a.localeCompare(b))) hash.update(`${name}\0${content}\0`);
  hash.update(JSON.stringify(settings));
  return hash.digest("hex").slice(0, MARKER_LENGTH);
}

export const descriptionFor = (hash, sha) => `RentBook backend ${sha.slice(0, 7)} src:${hash}`;
export const hashIn = (description) => /\bsrc:([0-9a-f]+)\b/.exec(description ?? "")?.[1] ?? null;

/** deploy, skip (already up to date), or fail (the deployment ID is not in the project). */
export function decide({ hash, deployments, deploymentId, force }) {
  const current = deployments.find((d) => d.deploymentId === deploymentId);
  if (!current) return { action: "fail", reason: "The deployment ID was not found in the Apps Script project." };
  if (!force && hashIn(current.description) === hash) return { action: "skip", reason: "Backend source and configuration are unchanged." };
  return { action: "deploy", reason: force ? "Forced." : "Backend source or configuration changed." };
}

const readBackendFiles = (root) =>
  readdirSync(join(root, "apps-script")).filter((f) => f.endsWith(".gs") || f === "appsscript.json").map((f) => [`apps-script/${f}`, readFileSync(join(root, "apps-script", f), "utf8")]);

/** Runs the whole publish. `run(args, cwd)` calls clasp and returns its stdout (injected for tests). */
export function publish({ env, root, run, log = console.log }) {
  const missing = missingSettings(env);
  if (missing.length) {
    throw new Error(`Backend deploy is not set up: missing ${missing.join(", ")}. See "Automatic deployment" in the README.`);
  }
  const scriptId = env.APPS_SCRIPT_ID.trim();
  const deploymentId = env.APPS_SCRIPT_DEPLOYMENT_ID.trim();
  const force = env.FORCE_BACKEND === "true";
  const sha = env.GITHUB_SHA || "local";

  const files = readBackendFiles(root);
  const configuration = [["scripts/deploy-apps-script.mjs", readFileSync(join(root, "scripts/deploy-apps-script.mjs"), "utf8")]];
  const hash = sourceHash([...files, ...configuration], { clasp: CLASP_VERSION, scriptId, deploymentId });

  const work = mkdtempSync(join(tmpdir(), "apps-script-"));
  try {
    // fileExtension "gs" keeps the repo's Code.gs and the pulled copy the same file.
    writeFileSync(join(work, ".clasp.json"), JSON.stringify({ scriptId, fileExtension: "gs" }));

    const deployments = JSON.parse(run(["--json", "deployments"], work));
    const decision = decide({ hash, deployments, deploymentId, force });
    log(decision.reason);
    if (decision.action === "fail") throw new Error(decision.reason);
    if (decision.action === "skip") return { deployed: false, hash };

    run(["pull"], work);
    if (!existsSync(join(work, "appsscript.json"))) throw new Error("The project's manifest (appsscript.json) could not be pulled; nothing was changed.");
    for (const [name] of files.filter(([name]) => name.endsWith(".gs"))) cpSync(join(root, name), join(work, name.replace("apps-script/", "")));

    run(["push"], work);
    const result = JSON.parse(run(["--json", "deploy", "--deploymentId", deploymentId, "--description", descriptionFor(hash, sha)], work));
    if (result.deploymentId !== deploymentId || !Number.isInteger(Number(result.versionNumber))) {
      throw new Error("The deployment did not move to a new version as expected.");
    }
    log(`Deployed version ${result.versionNumber} to the existing deployment (same web app URL).`);
    return { deployed: true, hash, versionNumber: Number(result.versionNumber) };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/** The real clasp: pinned version, credentials from a private temp file, secret kept out of its environment. */
function clasp(authFile, env) {
  const childEnv = { ...env };
  delete childEnv.CLASPRC_JSON;
  return (args, cwd) =>
    execFileSync("npx", ["--yes", `@google/clasp@${CLASP_VERSION}`, "--auth", authFile, ...args], { cwd, env: childEnv, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function main() {
  const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
  const missing = missingSettings(process.env);
  if (missing.length) throw new Error(`Backend deploy is not set up: missing ${missing.join(", ")}. See "Automatic deployment" in the README.`);
  try {
    JSON.parse(process.env.CLASPRC_JSON);
  } catch {
    throw new Error("CLASPRC_JSON is not valid JSON. Store the contents of your ~/.clasprc.json file in that secret.");
  }
  const authDir = mkdtempSync(join(tmpdir(), "clasp-auth-"));
  const authFile = join(authDir, ".clasprc.json");
  try {
    writeFileSync(authFile, process.env.CLASPRC_JSON, { mode: 0o600 });
    publish({ env: process.env, root, run: clasp(authFile, process.env) });
  } finally {
    rmSync(authDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    // Only our own messages and clasp's stderr are shown; the credentials are never part of them.
    console.error(`::error::${String(error.stderr || error.message).trim().split("\n").slice(0, 6).join(" | ")}`);
    process.exit(1);
  }
}
