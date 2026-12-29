import assert from "node:assert";
import { existsSync, readFileSync } from "node:fs";
const required = [".gitignore","LICENSE","CONTRIBUTING.md","CODE_OF_CONDUCT.md","SECURITY.md","CHANGELOG.md",".env.example",".editorconfig",".prettierrc.json","eslint.config.js",".github/CODEOWNERS"];
for (const f of required) assert.ok(existsSync(f), `missing ${f}`);
if (existsSync("README.md")) { const readme = readFileSync("README.md","utf8"); assert.ok(!/[A-Za-z0-9._%+-]+\x40[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(readme.replace(/[^\s@]+@example\.invalid/g, "")), "no real email-shaped value in README"); }
console.log("prompt-off-multiplayer-game smoke tests passed");
