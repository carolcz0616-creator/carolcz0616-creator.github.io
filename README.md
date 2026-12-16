# Carol's Portfolio

这是 Carol 的个人作品集主页，使用原生 HTML 和 CSS 构建，并通过 GitHub Pages 发布。

- 个人主页：<https://carolcz0616-creator.github.io/>
- 数据项目：[Macau Integrated Resort Market BI](https://carolcz0616-creator.github.io/macau-ir-bi-portfolio/)
- AIGC 项目：`hangzhou-aigc.html`（《请证明你是人》团队短片项目页）
- Hotel QA 项目：[Hotel QA Copilot](https://carolcz0616-creator.github.io/hotel-qa.html)（三例本地模型预录互动展示；2026-11-25 用户确认发布）。

## Steam 负评分析

`steam-reviews.html` 展示个人延伸分析。按 9、29、81 词切换对比，图中阴影为预期平均票数的逐点 95% 置信区间。仅使用汇总预测值，无评论原文或个人资料。使用 Python 3 运行 `python scripts/render-steam-charts.py <汇总结果目录>/curves.csv` 可更新四张图。模型更新时需同步核对首页及案例页的数字。

[Steam 分析 Notebook](https://carolcz0616-creator.github.io/steam-notebook.html) 直接展示 Python 代码和已执行输出，附个人延伸分析的 R 代码。下载版及 5 组 3000 × 1770 PNG 和 SVG 在 `assets/steam/notebook/`。第一格可独立核算主对比，完整拟合需要原小组的数据及基准脚本。

## Hotel QA Copilot 展示

使用自建虚构 Harbor Hotel 的三页标准，不包含真实酒店标准、公司数据或私有索引。页面仅加载静态预录结果，不连接模型，不接收自由提问。两则有据回答、一则未载明补偿金额的拒答；点击引用可核对 PDF 物理页和摘录。

- 预览：`http://localhost:8765/hotel-qa.html`
- 公开素材：`assets/hotel-qa/harbor-demo-standard-v1.pdf` 和 `recordings.json`。
- 录制：`scripts/record-hotel-demo.py --app-root <本地应用目录>`。需要 reportlab、pypdf、numpy，以及已加载的本机模型别名 `hotel-qa-embedding` / `hotel-qa-qwen`。录制独立构建合成资料，不读取或改动应用的私有索引。重录会覆盖这份展示资料，确认前保留本地。
- 记录保留模型描述、提示词、配置、英文检索问句、候选证据、原始生成与引用字符位置。引用摘录和页码已自动核对；语义由助手抽检，待用户确认。三个示例不是准确率评估。
- 补偿拒答的中文说明来自界面对 `insufficient_evidence` 状态的映射；原始模型输出保存在记录中。

## 本地预览

```powershell
python -m http.server 8765
```

然后打开 <http://localhost:8765/>。

## 更新流程

编辑页面后提交并推送到 `main`。GitHub Pages 完成部署后，固定主页地址和二维码会自动展示线上最新版本，无需重新生成链接或二维码。

## 简历资产

`resume-assets/` 中保存指向固定主页地址的 PNG 和 SVG 二维码。简历 PDF 中应同时保留可点击的文字链接。
