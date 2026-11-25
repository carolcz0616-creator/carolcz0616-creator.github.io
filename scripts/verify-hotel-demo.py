"""Check public demo PDF provenance and all local page/asset links."""
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
from urllib.parse import unquote, urlsplit

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
data = json.loads((ROOT / 'assets/hotel-qa/recordings.json').read_text(encoding='utf-8'))
pdf = ROOT / 'assets/hotel-qa/harbor-demo-standard-v1.pdf'
assert hashlib.sha256(pdf.read_bytes()).hexdigest() == data['document_sha256']
pages = [page.extract_text() for page in PdfReader(pdf).pages]
assert len(pages) == 3
assert [case['result']['status'] for case in data['cases']] == ['answered', 'answered', 'insufficient_evidence']
for source in data['sources']:
    raw = pages[source['pdf_page'] - 1]
    assert raw[source['char_start']:source['char_end']] == source['text']
    assert source['document_sha256'] == data['document_sha256']
for case in data['cases']:
    original = json.loads(case['raw_generation'])
    assert original['answerable'] == (case['result']['status'] == 'answered')
    assert len(original['claims']) == len(case['result']['claims'])
    assert all(item['document_sha256'] == data['document_sha256'] for item in case['evidence'])
    for original_claim, claim in zip(original['claims'], case['result']['claims']):
        assert original_claim['text'] == claim['text']
        citation = claim['citation']
        raw = pages[citation['pdf_page'] - 1]
        assert raw[citation['char_start']:citation['char_end']] == citation['quote']
        assert citation['document_sha256'] == data['document_sha256']
        assert original_claim['source_id'] == citation['source_id']
        assert ' '.join(original_claim['quote'].split()) == ' '.join(citation['quote'].split())


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls, self.ids = [], set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            assert attrs['id'] not in self.ids, f"Duplicate HTML id: {attrs['id']}"
            self.ids.add(attrs['id'])
        self.urls.extend(attrs[key] for key in ('href', 'src') if key in attrs)


for name in ['index.html', 'hotel-qa.html']:
    page = ROOT / name
    parser = Links()
    parser.feed(page.read_text(encoding='utf-8'))
    for url in parser.urls:
        parts = urlsplit(url)
        if parts.scheme or parts.netloc:
            continue
        target = (page.parent / unquote(parts.path)).resolve() if parts.path else page
        assert target.is_file(), f'Missing local link: {name} -> {url}'
        if parts.fragment and target.suffix == '.html':
            linked = Links()
            linked.feed(target.read_text(encoding='utf-8'))
            assert unquote(parts.fragment) in linked.ids, f'Missing anchor: {url}'
print('PASS: 3 PDF pages, SHA-256, source/quote positions, raw output consistency, refusal, local links and anchors')
