import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['scripts/render-legal.mjs']);
test('public legal pages have complete original content and consistent versioned acceptance evidence',async()=>{
 const manifest=JSON.parse(await readFile('legal/current.json','utf8'));
 const bundle=await readFile(`legal/${manifest.version}.json`);
 assert.equal(createHash('sha256').update(bundle).digest('hex'),manifest.documentHash);
 const parsed=JSON.parse(bundle);assert.equal(parsed.operator,'Layrs Lab');assert.equal(parsed.contact,'hello@layrs.xyz');
 assert.deepEqual(parsed.documents.map(d=>d.slug),['terms','privacypolicy']);
 for(const doc of parsed.documents){
  const page=await readFile(doc.slug+'.html','utf8');
  assert.ok(doc.sections.length>=17);assert.ok(page.split(/\s+/).length>=2000);
  assert.ok(page.includes(manifest.documentHash));assert.ok(page.includes('mailto:hello@layrs.xyz'));
  assert.ok(page.includes('aria-label="Document contents"'));assert.ok(page.includes('name="viewport"'));
  assert.ok(!/Publication review|Contact pending|legal-review-note|review draft|This draft|TODO|\{\{/.test(page));
  const ids=[...page.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);
  for(const [id] of doc.sections)assert.ok(page.includes(`href="#${id}"`));
  assert.ok(!/<script|onload=|onclick=/.test(page),'Reading legal documents needs no scripts or RPC');
 }
 assert.ok(parsed.documents[0].sections.some(s=>s[2].includes('do not impose mandatory arbitration')));
});
