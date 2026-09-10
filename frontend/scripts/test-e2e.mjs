import { spawn } from "node:child_process";
import { once } from "node:events";
import path from "node:path";
const frontend = process.cwd();
const python =
  process.env.TEST_PYTHON ||
  path.resolve(
    "../backend/.venv",
    process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
  );
const children = [];
function start(command, args, options = {}) {
  const child = spawn(command, args, {
    cwd: frontend,
    stdio: "inherit",
    windowsHide: true,
    ...options,
  });
  children.push(child);
  return child;
}
async function alive(url) {
  try {
    return (await fetch(url, { signal: AbortSignal.timeout(1000) })).ok;
  } catch {
    return false;
  }
}
async function wait(url, child) {
  for (let i = 0; i < 120; i++) {
    if (await alive(url)) return;
    if (child.exitCode !== null)
      throw new Error("Test server exited before becoming ready.");
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Test server did not start.");
}
let status = 1;
try {
  if (
    (await alive("http://127.0.0.1:5101/api/health")) ||
    (await alive("http://127.0.0.1:3101"))
  )
    throw new Error("Test ports 3101/5101 are already in use.");
  const backend = start(python, ["tests/serve_fixture.py"], {
    cwd: path.resolve("../backend"),
  });
  await wait("http://127.0.0.1:5101/api/health", backend);
  const server = start(process.execPath, ["dist/server.cjs"], {
    env: {
      ...process.env,
      NODE_ENV: "production",
      PORT: "3101",
      BACKEND_URL: "http://127.0.0.1:5101",
    },
  });
  await wait("http://127.0.0.1:3101", server);
  const runner = start(process.execPath, [
    "node_modules/@playwright/test/cli.js",
    "test",
    ...process.argv.slice(2),
  ]);
  const [code] = await once(runner, "exit");
  status = code ?? 1;
} catch (error) {
  console.error(error.message);
} finally {
  // Only terminate the direct test subprocesses created by this launcher.
  for (const child of children.reverse())
    if (child.exitCode === null) {
      child.kill();
      await Promise.race([
        once(child, "exit"),
        new Promise((r) => setTimeout(r, 2000)),
      ]);
    }
}
process.exitCode = status;
