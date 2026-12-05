import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const recipesDir = path.join(rootDir, "recipes");
const payloadsDir = path.join(rootDir, "payloads");

const LIVE_MODELS = new Set([
  "zai-org/GLM-5.3-Flash",
  "deepseek-ai/DeepSeek-V4.1-Flash-1017",
  "zai-org/GLM-5.3",
  "deepseek-ai/DeepSeek-V4.1-Flash-1017-Fast",
  "zai-org/GLM-5.3-Fast",
  "zai-org/GLM-5.3-Flash-Fast",
  "moonshotai/Kimi-K3.1-Pro",
]);

test("all JSON payloads are valid, reference active live models, and conform to OpenAI/Anthropic schemas", () => {
  const files = fs.readdirSync(payloadsDir).filter(f => f.endsWith(".json"));
  assert.equal(files.length, 6);

  for (const file of files) {
    const payload = JSON.parse(fs.readFileSync(path.join(payloadsDir, file), "utf8"));
    assert.ok(LIVE_MODELS.has(payload.model), `${file}: invalid model ${payload.model}`);
    assert.ok(Array.isArray(payload.messages) && payload.messages.length > 0, `${file}: messages missing`);
    assert.ok(Number.isInteger(payload.max_tokens) && payload.max_tokens > 0, `${file}: max_tokens invalid`);
    if (file === "vision.json") {
      assert.notEqual(payload.model, "zai-org/GLM-5.3", "vision payload must use a vision-capable model");
      assert.notEqual(payload.model, "zai-org/GLM-5.3-Fast", "vision payload must use a vision-capable model");
    }
    if (file === "tool-calling.json") {
      assert.equal(payload.tools[0].function.parameters.type, "object");
    }
  }
});

test("all shell recipes target api.cerasai.cloud/v1 and contain zero hardcoded secrets", () => {
  const scripts = fs.readdirSync(recipesDir).filter(f => f.endsWith(".sh"));
  assert.equal(scripts.length, 8);

  for (const script of scripts) {
    const content = fs.readFileSync(path.join(recipesDir, script), "utf8");
    assert.ok(content.includes("https://api.cerasai.cloud/v1"), `${script}: missing default base URL`);
    assert.ok(!/\bsk-ceras-[A-Za-z0-9_-]{12,}\b/.test(content), `${script}: must not contain hardcoded secret`);
  }
});

test("mock HTTP round-trip verifies all cookbook payloads", async () => {
  const received = [];
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    received.push({ path: req.url, model: parsed.model });
    res.writeHead(200, { "Content-Type": "application/json", "x-request-id": "mock-req" });
    res.end(JSON.stringify({ ok: true }));
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  try {
    for (const file of fs.readdirSync(payloadsDir).filter(f => f.endsWith(".json"))) {
      const endpoint = file === "anthropic-messages.json" ? "/v1/messages" : "/v1/chat/completions";
      const body = fs.readFileSync(path.join(payloadsDir, file), "utf8");
      const headers = endpoint === "/v1/messages"
        ? { "x-api-key": "sk-ceras-test", "anthropic-version": "2023-06-01", "Content-Type": "application/json" }
        : { Authorization: "Bearer sk-ceras-test", "Content-Type": "application/json" };
      const resp = await fetch(`http://127.0.0.1:${port}${endpoint}`, { method: "POST", headers, body });
      assert.equal(resp.status, 200);
    }
    assert.equal(received.length, 6);
  } finally {
    server.close();
  }
});

test("shell recipes execute cleanly under bash with trailing-slash CERASAI_BASE_URL", async t => {
  const bashCandidates = process.platform === "win32"
    ? ["C:\\Program Files\\Git\\bin\\bash.exe", "bash"]
    : ["bash"];
  const bashBin = bashCandidates.find(c => c === "bash" || fs.existsSync(c));
  if (!bashBin) {
    t.skip("bash not available on this host");
    return;
  }

  const seenPaths = [];
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks).toString("utf8");
    if (body) JSON.parse(body);
    seenPaths.push(req.url);
    res.writeHead(200, { "Content-Type": "application/json", "x-request-id": "bash-ok" });
    res.end(JSON.stringify({ ok: true }));
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  try {
    const scripts = fs.readdirSync(recipesDir).filter(f => f.endsWith(".sh")).sort();
    for (const script of scripts) {
      const { stdout } = await execFileAsync(bashBin, ["-c", `bash "recipes/${script}"`], {
        cwd: rootDir,
        env: {
          ...process.env,
          CERASAI_BASE_URL: `http://127.0.0.1:${port}/v1/`,
          CERASAI_API_KEY: "sk-ceras-mock-test",
        },
        timeout: 10_000,
      });
      assert.equal(JSON.parse(stdout.trim()).ok, true, `${script} did not return ok`);
    }
    assert.equal(seenPaths.length, 8);
    assert.ok(seenPaths.every(p => !p.includes("//")), `Unexpected double slash in ${seenPaths.join(", ")}`);
  } finally {
    server.close();
  }
});
