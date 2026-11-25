# Synthetic demonstration assets

Original fictional Harbor Hotel standards, created for this portfolio on 2026-11-25. No real hotel's policy, rating body standard, private collection, guest record, or company data is included.

- `harbor-demo-standard-v1.pdf`: three physical pages, one original clause per page; page numbers are 1-based.
- `recordings.json`: three actual LM Studio local inference recordings using Nomic Embed Text v1.5 Q4_K_M and Qwen3.5-4B Q4_K_M, with original generation JSON and validated citations. Full settings and prompt are included. The web page displays saved results; it does not run inference.

The standalone recorder imports the local application's loopback client, query translation, exact vector ranking and grounded answer generation. It uses a separate synthetic PDF and one clause per page, not the private collection's ingestion or active index. Top-k=3, threshold=0.25 (uncalibrated), temperature=0, seed=42. These three selected examples are an illustrative walkthrough, not a benchmark or general accuracy claim.

The refusal has no claims or answer citation. Its Chinese explanatory sentence is interface copy mapped from the recorded refusal status. Retrieved candidate pages remain available for inspection and are explicitly distinguished from cited answers.

Automated checks compare PDF hash, physical pages and character spans, and verify that displayed claim text matches the original generated claim. The assistant checked the two answers against the synthetic clauses and visually reviewed all three PDF pages. The user approved the portfolio preview and publication on 2026-11-25; this is not a formal domain accuracy evaluation. Exact excerpt matching does not validate semantic support for arbitrary future answers.

## Local checks

```text
python scripts/verify-hotel-demo.py
node --check hotel-qa.js
```

Prepublication browser checks completed: three scenario switches, page browsing, citation-to-page navigation and highlight, refusal without stale citations, raw-record expansion, homepage entry, keyboard focus, desktop (1440px) and phone (390px) layouts without horizontal overflow; no browser error/warning logs observed. Publication was authorized by the user on 2026-11-25.
