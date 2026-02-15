import path from "node:path";
import { startGenerator } from "./generateDummy";
import { runArchiveSim } from "./archiveSim";

async function main() {
  const root = path.resolve("./demo");

  // Folder A generator + archiver
  startGenerator({
    outDir: path.join(root, "AFS_CREATED"),
    eventTypes: ["addPallet", "NotifyPalletComplete"],
    filesPerTick: 2,
    minRows: 5,
    maxRows: 25,
    tickMs: 3000,
  });

  runArchiveSim(path.join(root, "AFS_CREATED"));

  // Folder B generator + archiver
  startGenerator({
    outDir: path.join(root, "SYM_CREATED"),
    eventTypes: ["addPallet", "NotifyPalletComplete"],
    filesPerTick: 1,
    minRows: 3,
    maxRows: 15,
    tickMs: 5000,
  });

  runArchiveSim(path.join(root, "SYM_CREATED"));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
