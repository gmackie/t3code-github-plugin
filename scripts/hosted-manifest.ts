import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import installed from "../t3-plugin.json" with { type: "json" };

const [clientId, directory, scope, ...extra] = process.argv.slice(2);
if (!clientId || !/^[\w.-]+$/.test(clientId) || !directory ||
    (scope !== undefined && scope !== "--private-repos") || extra.length > 0) {
  throw new Error("Usage: bun run hosted-manifest <public OAuth client ID> <directory> [--private-repos]");
}
if (/^(gh[pousr]_|github_pat_)/i.test(clientId)) {
  throw new Error("Use the public OAuth client ID from the app registration.");
}
const manifest = {
  schemaVersion: 2,
  id: "com.t3code.github-hosted",
  displayName: "GitHub (hosted)",
  version: installed.version,
  description: "Read GitHub repositories and pull requests through GitHub’s hosted MCP server.",
  mcpServer: {
    name: "github-hosted",
    transport: {
      type: "http",
      url: "https://api.githubcopilot.com/mcp/readonly",
      headers: [],
      auth: { type: "oauth", clientId, scopes: scope ? ["repo"] : [] },
    },
  },
  contributes: { panels: [], commands: [] },
  t3Tools: [],
};
await mkdir(directory, { recursive: true });
await writeFile(join(directory, "t3-plugin.json"), JSON.stringify(manifest, null, 2) + "\n", { flag: "wx" });
