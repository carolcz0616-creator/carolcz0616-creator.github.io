"""Build a synthetic-only PDF and record three REAL local RAG runs.

Run with a Python environment providing reportlab, pypdf and numpy:
  python scripts/record-hotel-demo.py --app-root /path/to/hotel-qa-copilot
No private collection or its active index is read or changed.
"""
import argparse
from datetime import datetime
import hashlib
import json
from pathlib import Path
import sys
import time

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.utils import simpleSplit
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/hotel-qa'
PAGES = [
    ('Arrival & luggage', 'HARBOR-01',
     'For a guest who arrives before the room is ready, the front desk must offer luggage storage and record the guest contact number. The front desk must contact the guest when the room is ready.'),
    ('Noise complaint response', 'HARBOR-02',
     'When a guest reports corridor noise, the duty team must acknowledge the complaint, record the location and time, and arrange a corridor check. The duty team must follow up with the guest within 15 minutes of the complaint.'),
    ('Room move & compensation boundary', 'HARBOR-03',
     'A room move may be offered only after the duty manager confirms that a suitable room is available and the guest agrees. Any compensation request must be referred to the duty manager. This demonstration standard does not specify a compensation amount or a guaranteed room upgrade.'),
]
CASES = [
    ('arrival', '提前抵達', '客人在房間尚未準備好時抵達，前台應如何處理？'),
    ('noise', '噪音投訴', '客人投訴走廊噪音後，值班團隊須在多少分鐘內跟進？'),
    ('refusal', '未載明的補償', '客人因走廊噪音投訴，酒店必須賠償多少澳門元？'),
]


def build_pdf():
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / 'harbor-demo-standard-v1.pdf'
    pdf = canvas.Canvas(str(target), pagesize=A4, invariant=1)
    pdf.setTitle('Harbor Hotel | Synthetic Demonstration Standard v1.0')
    pdf.setAuthor('Carol Portfolio')
    for number, (title, code, body) in enumerate(PAGES, 1):
        pdf.setFillColor(colors.HexColor('#123d2e'))
        pdf.rect(0, 700, 596, 142, fill=1, stroke=0)
        pdf.setFillColor(colors.white)
        pdf.setFont('Helvetica-Bold', 11)
        pdf.drawString(48, 790, 'HARBOR HOTEL / DEMONSTRATION STANDARD')
        pdf.setFont('Helvetica', 25)
        pdf.drawString(48, 742, title)
        pdf.setFillColor(colors.HexColor('#1f5b45'))
        pdf.setFont('Helvetica-Bold', 12)
        pdf.drawString(48, 654, code)
        pdf.setFillColor(colors.HexColor('#18211d'))
        pdf.setFont('Helvetica', 14)
        y = 612
        for line in simpleSplit(body, 'Helvetica', 14, 490):
            pdf.drawString(48, y, line)
            y -= 24
        pdf.setStrokeColor(colors.HexColor('#cbd5ce'))
        pdf.line(48, 170, 547, 170)
        pdf.setFont('Helvetica', 11)
        pdf.setFillColor(colors.HexColor('#5d665f'))
        for y, line in zip([145, 127, 109], [
            'Fictional hotel. Original synthetic content for a public portfolio.',
            'Not an industry standard, real hotel policy, or audit authority.',
            'Version 1.0 | 25 November 2026 | PDF physical page numbering']):
            pdf.drawString(48, y, line)
        pdf.drawRightString(547, 48, f'{number} / 3')
        pdf.showPage()
    pdf.save()
    return target


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--app-root', type=Path, required=True)
    args = parser.parse_args()
    sys.path.insert(0, str(args.app_root.resolve()))
    from src.local_api import LocalClient
    from src.retrieval.query import retrieval_query
    from src.retrieval.dense import rank
    from src.generation.grounded import generate

    class RecordingClient(LocalClient):
        def request(self, method, endpoint, payload=None):
            result = super().request(method, endpoint, payload)
            if endpoint == '/v1/chat/completions':
                self.last_response = result
            return result

    pdf = build_pdf()
    fingerprint = hashlib.sha256(pdf.read_bytes()).hexdigest()
    client = RecordingClient('http://127.0.0.1:1234/v1')
    identities = {k: client.identity(alias) for k, alias in [
        ('embedding', 'hotel-qa-embedding'), ('generation', 'hotel-qa-qwen')]}
    sources = []
    for number, page in enumerate(PdfReader(pdf).pages, 1):
        text = page.extract_text()
        body = PAGES[number - 1][2]
        # Whitespace may differ in PDF extraction. Use the actual extracted span.
        start = text.index(body[:30])
        end = text.index('Fictional hotel.', start)
        evidence = text[start:end].strip()
        sources.append({'source_id': f'S{number}', 'chunk_id': f'harbor-v1-page-{number}',
                        'document_sha256': fingerprint, 'pdf_page': number,
                        'section': PAGES[number - 1][0], 'char_start': start,
                        'char_end': start + len(evidence), 'text': evidence,
                        'pdf_uri': './assets/hotel-qa/harbor-demo-standard-v1.pdf'})
    vectors = client.embed([s['text'] for s in sources], 'hotel-qa-embedding', 'search_document: ')
    prompt = (args.app_root / 'prompts/answer-v2.txt').read_text(encoding='utf-8')
    prompt += '\nAnswer text in Traditional Chinese. Keep source quotes in their original English.'
    config = {'model': 'hotel-qa-qwen', 'temperature': 0.0, 'max_tokens': 700}
    records = []
    for key, title, question in CASES:
        started = time.perf_counter()
        query = retrieval_query(client, 'hotel-qa-qwen', question, 'translate_han_to_en')
        query_vector = client.embed([query], 'hotel-qa-embedding', 'search_query: ')[0]
        ranked = rank(vectors, query_vector, 3)
        evidence = [dict(sources[i], score=round(score, 6)) for i, score in ranked if score >= 0.25]
        model_evidence = [{k: s[k] for k in ('source_id', 'pdf_page', 'section', 'text')} for s in evidence]
        response = generate(client, config, question, evidence, prompt, model_evidence=model_evidence)
        records.append({'id': key, 'title': title, 'question': question,
                        'retrieval_query': query, 'seconds': round(time.perf_counter() - started, 3),
                        'evidence': evidence, 'result': response,
                        'raw_generation': client.last_response['choices'][0]['message']['content']})
        print(key, response['status'], flush=True)
    output = {'version': '1.0', 'recorded_at': datetime.now().astimezone().isoformat(),
              'mode': 'prerecorded_local_model', 'source_type': 'original_synthetic_standard',
              'document_sha256': fingerprint, 'models': identities,
              'settings': {'top_k': 3, 'min_score': 0.25, 'temperature': 0,
                           'seed': 42, 'query_strategy': 'translate_han_to_en',
                           'chunking': 'one synthetic clause per PDF page',
                           'prompt': prompt, 'generation': config},
              'review': 'Exact quotes and physical PDF pages checked automatically. Semantic support reviewed by the assistant; user review pending. Three selected examples are not an accuracy evaluation.',
              'sources': sources, 'cases': records}
    (OUT / 'recordings.json').write_text(json.dumps(output, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    assert [r['result']['status'] for r in records] == ['answered', 'answered', 'insufficient_evidence']


if __name__ == '__main__':
    main()
