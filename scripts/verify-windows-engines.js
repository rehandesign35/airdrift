// Verify before signing. Authenticode changes file bytes.
// Source archive and its digest are documented in THIRD-PARTY.md.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const expected = {
  "llama/LICENSE": "bcd8ec749126d45cb06737d0690295d73df4b6e7e194205bcf91190368f27285",
  "llama/llama-server-arm64.exe": "c52994c67f4274cf241a12fe09f66d0d368443faf932462114ca99f524aee90e",
  "llama/llama-server.exe": "cd5d5717099d336da4fc1c64c0c0242726356a0a782a570e7dbb922a6597da23",
  "whisper/ggml-base-q5_1.bin": "422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898",
  "whisper/LICENSE": "bcd8ec749126d45cb06737d0690295d73df4b6e7e194205bcf91190368f27285",
  "whisper/whisper-server-arm64.exe": "faa0420658ae1217f92fa1f54f3e85dbf2a1fc095e82e0f88875abc0d73133c2",
  "whisper/whisper-server-compat.exe": "f807da088620f91aed81a5deb19dd55dac2bcb8fb7ce79d4b75a45a990f3be85",
  "whisper/whisper-server.exe": "d533486f7f5410dbcb4ad62e13769006ea81d56190ff9d2ffed8c5a38691d680"
};
async function verify(root) {
  for (const [relative, digest] of Object.entries(expected)) {
    const hash = createHash("sha256");
    for await (const chunk of fs.createReadStream(path.join(root, relative)))
      hash.update(chunk);
    if (hash.digest("hex") !== digest)
      throw Error("Unexpected native component: " + relative);
  }
  console.log("Verified all eight pinned Windows engine files.");
}
if (require.main === module) {
  const root = process.argv[2];
  if (!root) throw Error("Specify the unpacked resources directory.");
  verify(root).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
