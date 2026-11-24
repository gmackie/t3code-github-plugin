import { expect, it } from "bun:test";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import manifest from "../t3-plugin.json";

it("writes an opt-in read-only hosted manifest without replacing the local panels", async () => {
  const dir = await mkdtemp(join(tmpdir(), "github-hosted-"));
  const target = join(dir, "t3-plugin.json");
  const script = new URL("../scripts/hosted-manifest.ts", import.meta.url).pathname;
  try {
    const proc = Bun.spawn(["bun", script, "owners-public-client-id", dir], { stderr: "pipe" });
    expect(await proc.exited).toBe(0);
    const hosted = JSON.parse(await readFile(target, "utf8"));
    expect(hosted.id).not.toBe(manifest.id);
    expect(hosted.mcpServer).toEqual({
      name: "github-hosted",
      transport: { type: "http", url: "https://api.githubcopilot.com/mcp/readonly",
        auth: { type: "oauth", clientId: "owners-public-client-id", scopes: [] }, headers: [] },
    });
    expect(hosted.contributes.panels).toEqual([]);
    const privateDir = join(dir, "private");
    const privateManifest = Bun.spawn(["bun", script, "owners-public-client-id", privateDir, "--private-repos"]);
    expect(await privateManifest.exited).toBe(0);
    const privateConfig = JSON.parse(await readFile(join(privateDir, "t3-plugin.json"), "utf8"));
    expect(privateConfig.mcpServer.transport.auth.scopes).toEqual(["repo"]);
    await writeFile(target, "existing manifest");
    const duplicate = Bun.spawn(["bun", script, "owners-public-client-id", dir], { stderr: "pipe" });
    expect(await duplicate.exited).not.toBe(0);
    expect(await readFile(target, "utf8")).toBe("existing manifest");
  } finally { await rm(dir, { recursive: true, force: true }); }
});
