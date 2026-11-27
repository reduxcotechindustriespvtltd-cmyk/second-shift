// OpenNext config for Cloudflare — see https://opennext.js.org/cloudflare
//
// Deliberately minimal: the production worker has no KV/R2/D1 bindings, so no
// incremental-cache override is wired up here. Every page is either static or
// `force-dynamic` (the admin screens), so there is no ISR cache to persist.
// Add an incremental cache override here only alongside the matching binding
// in wrangler.jsonc.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig();
