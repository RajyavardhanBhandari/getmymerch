// brand/assets is the single source for approved artwork; the site serves a copy.
import { cpSync, rmSync } from "node:fs";

rmSync("public/brand", { recursive: true, force: true });
cpSync("brand/assets", "public/brand", {
  recursive: true,
  filter: (src) => !src.endsWith(".md"),
});
