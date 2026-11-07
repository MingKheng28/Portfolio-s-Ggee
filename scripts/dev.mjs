import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";

const port = 3000;
const hostname = "localhost";
const isWindows = process.platform === "win32";

function findWindowsListenerPids() {
  const output = execFileSync("netstat.exe", ["-ano", "-p", "tcp"], {
    encoding: "utf8"
  });
  const pids = new Set();

  for (const line of output.split(/\r?\n/)) {
    const columns = line.trim().split(/\s+/);
    if (columns[0] !== "TCP" || columns[1]?.split(":").at(-1) !== String(port)) continue;
    if (columns[3] === "LISTENING" && /^\d+$/.test(columns[4] ?? "")) pids.add(columns[4]);
  }

  return [...pids];
}

function getWindowsCommandLine(pid) {
  return execFileSync(
    "powershell.exe",
    ["-NoProfile", "-Command", `(Get-CimInstance Win32_Process -Filter 'ProcessId = ${pid}').CommandLine`],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
  ).trim();
}

async function isPortAvailable() {
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", () => resolve(false));
    server.listen(port, hostname, () => server.close(() => resolve(true)));
  });
}

async function resetPort() {
  if (await isPortAvailable()) return;

  if (!isWindows) {
    console.error(`Port ${port} is already in use. Stop its Next.js dev server and retry.`);
    process.exit(1);
  }

  const pids = findWindowsListenerPids();
  if (pids.length === 0) {
    console.error(`Port ${port} is occupied, but its listener could not be identified.`);
    process.exit(1);
  }

  for (const pid of pids) {
    let commandLine = "";
    try {
      commandLine = getWindowsCommandLine(pid);
    } catch {
      // The process may have exited while the listener list was being read.
      continue;
    }

    if (!/\bnext(?:\.cmd)?\s+dev\b/i.test(commandLine)) {
      console.error(`Port ${port} is held by a non-Next.js process (PID ${pid}); leaving it untouched.`);
      process.exit(1);
    }

    console.log(`Stopping the existing Next.js dev server on port ${port} (PID ${pid})...`);
    try {
      execFileSync("taskkill.exe", ["/PID", pid, "/T", "/F"], { stdio: "ignore" });
    } catch {
      // Verify below; taskkill can fail if the process exited concurrently.
    }
  }

  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (await isPortAvailable()) return;
    await delay(200);
  }

  console.error(`Port ${port} is still occupied after stopping the existing dev server.`);
  process.exit(1);
}

await resetPort();

const command = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const child = spawn(command, ["exec", "next", "dev", "--hostname", hostname, "--port", String(port)], {
  stdio: "inherit",
  shell: isWindows
});

child.on("error", (error) => {
  console.error("Could not start Next.js dev server:", error.message);
  process.exitCode = 1;
});

child.on("exit", (code, signal) => {
  process.exitCode = signal ? 1 : (code ?? 1);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
