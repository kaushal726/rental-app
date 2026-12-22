/* The backend deploy run against a fake clasp: what it pushes, when it skips, how it fails. */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module without type declarations
import { decide, descriptionFor, hashIn, publish, sourceHash } from "./deploy-apps-script.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const env = { APPS_SCRIPT_ID: "script-1", APPS_SCRIPT_DEPLOYMENT_ID: "dep-1", CLASPRC_JSON: "{}", GITHUB_SHA: "abcdef123456" };
const MANIFEST = JSON.stringify({ timeZone: "Asia/Kolkata", webapp: { access: "ANYONE_ANONYMOUS", executeAs: "USER_DEPLOYING" }, oauthScopes: ["x"] });

interface Project { description: string; pushed?: { manifest: string; code: string }; calls: string[]; failOn?: string }

/** A fake Apps Script project behind the clasp commands the deploy uses. */
function fakeClasp(project: Project) {
  return (args: string[], cwd: string): string => {
    const command = args.find((a) => ["deployments", "pull", "push", "deploy"].includes(a))!;
    project.calls.push(command);
    if (project.failOn === command) throw new Error(`${command} failed`);
    if (command === "deployments") return JSON.stringify([{ deploymentId: "dep-1", versionNumber: 3, description: project.description }]);
    if (command === "pull") {
      writeFileSync(join(cwd, "appsscript.json"), MANIFEST);
      writeFileSync(join(cwd, "Code.gs"), "// old code");
    }
    if (command === "push") project.pushed = { manifest: readFileSync(join(cwd, "appsscript.json"), "utf8"), code: readFileSync(join(cwd, "Code.gs"), "utf8") };
    if (command === "deploy") {
      project.description = args[args.indexOf("--description") + 1];
      return JSON.stringify({ deploymentId: args[args.indexOf("--deploymentId") + 1], versionNumber: 4 });
    }
    return "";
  };
}

const deploy = (project: Project, extra: Record<string, string> = {}) => publish({ env: { ...env, ...extra }, root, run: fakeClasp(project), log: () => undefined });

describe("backend deploy", () => {
  it("pushes the repo code next to the project's own manifest and moves the same deployment", () => {
    const project: Project = { description: "made by hand", calls: [] };
    expect(deploy(project)).toMatchObject({ deployed: true, versionNumber: 4 });
    expect(project.calls).toEqual(["deployments", "pull", "push", "deploy"]);
    expect(project.pushed!.manifest).toBe(MANIFEST);
    expect(project.pushed!.code).toBe(readFileSync(join(root, "apps-script/Code.gs"), "utf8"));
  });

  it("skips when nothing changed, unless forced", () => {
    const project: Project = { description: "made by hand", calls: [] };
    deploy(project);
    project.calls = [];
    expect(deploy(project, { GITHUB_SHA: "another0000" })).toMatchObject({ deployed: false });
    expect(project.calls).toEqual(["deployments"]);
    expect(deploy(project, { FORCE_BACKEND: "true" })).toMatchObject({ deployed: true });
  });

  it("stops at the first failure and never deploys after a failed push", () => {
    const project: Project = { description: "", calls: [], failOn: "push" };
    expect(() => deploy(project)).toThrow("push failed");
    expect(project.calls).toEqual(["deployments", "pull", "push"]);
  });

  it("refuses an unknown deployment ID and missing settings", () => {
    expect(() => deploy({ description: "", calls: [] }, { APPS_SCRIPT_DEPLOYMENT_ID: "nope" })).toThrow(/not found/);
    expect(() => deploy({ description: "", calls: [] }, { CLASPRC_JSON: "" })).toThrow(/CLASPRC_JSON/);
  });

  it("fingerprints files and configuration, and reads the fingerprint back", () => {
    const files = [["b", "2"], ["a", "1"]];
    const hash = sourceHash(files, { id: "x" });
    expect(sourceHash([...files].reverse(), { id: "x" })).toBe(hash);
    expect(sourceHash([["a", "1"], ["b", "3"]], { id: "x" })).not.toBe(hash);
    expect(sourceHash(files, { id: "y" })).not.toBe(hash);
    expect(hashIn(descriptionFor(hash, "abcdef123456"))).toBe(hash);
    expect(decide({ hash, deployments: [], deploymentId: "dep-1", force: false }).action).toBe("fail");
  });
});
