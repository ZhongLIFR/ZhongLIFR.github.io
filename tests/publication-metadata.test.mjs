import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const source = await readFile(new URL('../docs/publication-metadata.js', import.meta.url), 'utf8');
const {citationFor, isPublicPaper, isSelectedPaper, resourceLinksFor, statusLabel} =
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const papers = JSON.parse(await readFile(new URL('../docs/publications.json', import.meta.url), 'utf8'));

test('accepted papers are selectable before a PDF or Scholar record is available', () => {
  const accepted = papers.filter(p => p.forthcoming);
  assert.ok(accepted.length);
  for (const p of accepted) {
    assert.ok(isPublicPaper(p));
    if (p.ranks.includes('CCF A')) assert.ok(isSelectedPaper(p));
    assert.equal(statusLabel(p), 'Accepted');
    const bib = citationFor(p);
    assert.ok(bib.includes(p.venue));
    assert.match(bib, /note = \{Accepted\}/);
    assert.doesNotMatch(bib, /[#*]|undefined|Under review/);
    if (!p.url) {
      assert.doesNotMatch(bib, /url =/);
      assert.ok(!resourceLinksFor(p).some(link => link.label === 'Paper'));
    }
  }
});

test('preprint status and BibTeX convey revision without disclosing a submission venue', () => {
  const preprint = {
    id: 'fn', title: 'Example', authors: 'Zhong Li*, and Co Author*', url: 'https://arxiv.org/abs/2502.17119',
    venue: 'Private venue', outlet: 'Private venue, 2027', ranks: ['CCF A'], status: 'review', majorRevision: true
  };
  assert.equal(statusLabel(preprint), 'Major revision');
  assert.equal(isSelectedPaper(preprint), false);
  assert.equal(isPublicPaper({...preprint, url: ''}), false);
  const bib = citationFor(preprint);
  assert.match(bib, /note = \{Major revision\}/);
  assert.doesNotMatch(bib, /Private venue|2027|CCF|[#*]/);
  assert.equal(statusLabel({...preprint, majorRevision: false}), 'Under review');
  assert.equal(statusLabel({...preprint, status: 'preprint'}), '');
});
