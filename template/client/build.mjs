// Client bundle for the space, plus the ears worker.
//
// buildClient() is the SDK's own build of the page (one JS bundle). The ears
// worker (src/core/ears.worker.ts) is bundled separately afterwards into
// dist/assets/ears.worker.data: the staged client must contain exactly one JS
// bundle, so the worker ships as a data file that the page fetches and starts
// from a Blob URL. chibi-asr's wasm is inlined as base64, so the Blob worker
// needs no other file.
import { readFile } from "node:fs/promises";
import { buildClient } from "@hatch/space-sdk/build";

await buildClient();

const wasmBase64 = {
  name: "wasm-base64",
  setup(build) {
    build.onLoad({ filter: /\.wasm$/ }, async (args) => ({
      contents: `export default ${JSON.stringify((await readFile(args.path)).toString("base64"))};`,
      loader: "js",
    }));
  },
};

const workers = await Bun.build({
  entrypoints: [`${import.meta.dir}/src/core/ears.worker.ts`],
  outdir: `${import.meta.dir}/dist/assets`,
  target: "browser",
  minify: true,
  naming: { entry: "[name].data", asset: "[name]-[hash].[ext]", chunk: "[name]-[hash].[ext]" },
  plugins: [wasmBase64],
});
if (!workers.success) {
  for (const log of workers.logs) console.error(log.message);
  throw new Error("ears worker bundle failed");
}
