// Lets Node run the app's TypeScript files directly (dev scripts only): resolves "@/..." and
// extensionless imports to .ts/.tsx files, and makes "server-only" an empty module.
import { registerHooks } from "node:module";
import { statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const isFile = (file) => statSync(file, { throwIfNoEntry: false })?.isFile() ?? false;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return { url: "data:text/javascript,export {}", shortCircuit: true };
    let target = null;
    if (specifier.startsWith("@/")) target = path.join(root, specifier.slice(2));
    else if (/^\.\.?\//.test(specifier) && context.parentURL?.startsWith("file:") && !context.parentURL.includes("/node_modules/")) {
      target = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
    }
    if (target) {
      for (const candidate of [target, `${target}.ts`, `${target}.tsx`, path.join(target, "index.ts")]) {
        if (isFile(candidate)) return nextResolve(pathToFileURL(candidate).href, context);
      }
    }
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      // Packages without an exports map (next/headers): Node wants the file extension.
      if (error?.code === "ERR_MODULE_NOT_FOUND" && !specifier.startsWith(".")) return nextResolve(`${specifier}.js`, context);
      throw error;
    }
  },
});
