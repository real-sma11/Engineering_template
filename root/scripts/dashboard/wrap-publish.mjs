#!/usr/bin/env node
// wrap-publish.mjs — wraps publish.html (page content only, written by collect.mjs) into one complete HTML page for an
// optional private copy on a phone: a doctype, a viewport that respects the phone's safe areas, the title, a short
// description, and the dashboard's own styles and script inside. Node built-ins only. It publishes nothing: putting the
// page anywhere is a separate step the owner asks for (see README.md, "A copy for your phone").
//
// Usage (from the repository root):
//   node scripts/dashboard/wrap-publish.mjs [<output file>]     default: <out>/phone.html
//   Options: --repo <dir> --out <dir> --config <dir> (see common.mjs).

import { readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs, resolveContext } from './common.mjs';

const args = parseArgs();
const ctx = resolveContext(args);
const src0 = await readFile(path.join(ctx.out, 'publish.html'), 'utf8').catch(() => null);
if (src0 == null) {
  console.error('wrap-publish: publish.html was not found; run collect.mjs first.');
  process.exit(1);
}
let src = src0;
const m = src.match(/<title>(.*?)<\/title>\s*/);
const title = m ? m[1] : 'Live dashboard';
if (m) src = src.slice(0, m.index) + src.slice(m.index + m[0].length);
const head = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
  + `<title>${title}</title>`
  + '<meta name="description" content="A private status dashboard for a software project: the plans in flight with the stage each is in, what is waiting on the owner, what merged this week, the build runs and the open defects.">'
  + '<style>:root{box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n';
const page = `${head}${src}\n</body></html>\n`;
const target = args.rest[0] ? path.resolve(args.rest[0]) : path.join(ctx.out, 'phone.html');
const tmp = `${target}.tmp-${process.pid}`;
await writeFile(tmp, page, 'utf8');
await rename(tmp, target);
console.log(`wrap-publish: wrote ${path.basename(target)} (${page.length} characters)`);
