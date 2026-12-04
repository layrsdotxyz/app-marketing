import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {legalReview,legalDocuments} from '../data/legal-content.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
if(legalReview.status!=='authorized-publication'||legalReview.operator!=='Layrs Lab'||legalReview.contact!=='hello@layrs.xyz')throw Error('LEGAL_PUBLICATION_METADATA_REQUIRED');
const bundle={version:legalReview.version,effectiveDate:'2026-12-04',operator:legalReview.operator,contact:legalReview.contact,documents:legalDocuments};
const raw=JSON.stringify(bundle),documentHash=createHash('sha256').update(raw).digest('hex');
if(/legal-review-note|Publication review:|Contact pending:|review draft|This draft/.test(raw))throw Error('UNFINISHED_LEGAL_DOCUMENT');
await mkdir(path.join(root,'legal'),{recursive:true});
await writeFile(path.join(root,'legal',`${legalReview.version}.json`),raw);
await writeFile(path.join(root,'legal','current.json'),JSON.stringify({version:legalReview.version,documentHash,bundleUrl:`https://layrs.xyz/legal/${legalReview.version}.json`,termsUrl:'https://layrs.xyz/terms',privacyUrl:'https://layrs.xyz/privacypolicy'}));
for(const doc of legalDocuments){
 const toc=doc.sections.map(([id,title])=>`<a href="#${escape(id)}">${escape(title)}</a>`).join('');
 const content=doc.sections.map(([id,title,html])=>`<section id="${escape(id)}"><h2>${escape(title)}</h2>${html}</section>`).join('\n');
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(doc.title)} · Layrs</title><meta name="description" content="${escape(doc.description)}"><link rel="canonical" href="https://layrs.xyz/${doc.slug}"><meta name="theme-color" content="#161718"><link rel="icon" href="/layrs-mark.svg"><link rel="stylesheet" href="/legal.css"></head><body>
<a class="skip" href="#document">Skip to document</a><header class="legal-header"><a class="legal-brand" href="/" aria-label="Layrs home"><img src="/layrs-mark.svg" alt="" width="30" height="30"><b>LAYRS</b></a><nav aria-label="Legal navigation"><a href="/terms"${doc.slug==='terms'?' aria-current="page"':''}>Terms</a><a href="/privacypolicy"${doc.slug==='privacypolicy'?' aria-current="page"':''}>Privacy</a><a class="open-app" href="https://app.layrs.xyz">Open app <span aria-hidden="true">↗</span></a></nav></header>
<main><div class="legal-intro"><span class="eyebrow">LAYRS LAB · LEGAL</span><h1>${escape(doc.title)}</h1><p>${escape(doc.summary)}</p><div class="legal-meta"><span>Effective 4 December 2026</span><span>Version ${escape(legalReview.version)}</span></div></div>
<div class="legal-layout"><aside><details open><summary>Contents</summary><nav aria-label="Document contents">${toc}</nav></details></aside><article id="document">${content}<section class="legal-record"><h2>Document record</h2><p>The signed acceptance refers to the combined Terms and Privacy Policy version. <a href="/legal/${legalReview.version}.json">Download the exact versioned document</a>.</p><dl><dt>SHA-256</dt><dd>${documentHash}</dd></dl></section></article></div></main>
<footer class="legal-footer"><span>© 2026 Layrs Lab</span><a href="mailto:hello@layrs.xyz">hello@layrs.xyz</a><a href="#">Back to top ↑</a></footer></body></html>`;
 await writeFile(path.join(root,doc.slug+'.html'),html);
}
console.log(JSON.stringify({legalVersion:legalReview.version,documentHash,pages:legalDocuments.map(d=>'/'+d.slug)}));
