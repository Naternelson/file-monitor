import fs from "node:fs";
import crypto from "node:crypto";

export async function sha256File(filePath: string) {
  return await new Promise((res, rej) => {
    const hash = crypto.createHash("sha256");
    const s = fs.createReadStream(filePath);
    s.on("error", rej);
    s.on("data", (chunk) => hash.update(chunk));
    s.on("end", () => res(hash.digest("hex")));
  });
}
