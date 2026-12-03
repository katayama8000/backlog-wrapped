// ブラウザ用スクリプトをバンドルして src/generated/client.ts に文字列として書き出す。
// Worker と CLI はこれを import して HTML に埋め込む。
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";

const bundle = async (entry: string) => {
  const result = await build({ entryPoints: [entry], bundle: true, format: "esm", target: "es2022", minify: true, write: false });
  // HTML の <script> の中に入れるので、</script> で閉じられないようにする
  return result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
};

const [webJs, staticJs] = await Promise.all([bundle("src/client/web.ts"), bundle("src/client/static.ts")]);
mkdirSync("src/generated", { recursive: true });
writeFileSync(
  "src/generated/client.ts",
  `// npm run build で生成。手で編集しない\nexport const webJs = ${JSON.stringify(webJs)};\nexport const staticJs = ${JSON.stringify(staticJs)};\n`,
);
console.log(`built client: web ${(webJs.length / 1024).toFixed(1)} KB, static ${(staticJs.length / 1024).toFixed(1)} KB`);

// CLI は .tsx (JSX) を含むので、Node で直接動かせるようにバンドルする
await build({
  entryPoints: ["src/cli.tsx"],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  outfile: "dist/cli.mjs",
  packages: "bundle",
  logLevel: "warning",
});
