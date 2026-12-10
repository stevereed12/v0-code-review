import { mkdtempSync, rmSync } from "node:fs"
import { spawnSync } from "node:child_process"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))
const dir = mkdtempSync(join(root, ".white80-test-"))
const tsc = join(root, "node_modules", "typescript", "bin", "tsc")
try {
  for (const args of [
    [tsc, "--project", "tests/grid-tsconfig.json", "--outDir", dir],
    ["--test", join(dir, "tests", "grid-waitlist.test.js")],
  ]) {
    const result = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit" })
    if (result.status !== 0) {
      process.exitCode = result.status ?? 1
      break
    }
  }
} finally {
  rmSync(dir, { force: true, recursive: true })
}
