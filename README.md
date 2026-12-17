# Carol's Portfolio

这是 Carol 的个人作品集主页，使用原生 HTML 和 CSS 构建，并通过 GitHub Pages 发布。

- 个人主页：<https://carolcz0616-creator.github.io/>
- 数据项目：[Macau Integrated Resort Market BI](https://carolcz0616-creator.github.io/macau-ir-bi-portfolio/)
- AIGC 项目：`hangzhou-aigc.html`（《请证明你是人》团队短片项目页）
- Hotel QA 项目：[Hotel QA Copilot](https://carolcz0616-creator.github.io/hotel-qa.html)（三例本地模型预录互动展示；2026-11-25 用户确认发布）。

## 双语显示

首页、Steam、杭州短片、Hotel QA 和 404 页面提供 EN / 中文切换。首次访问默认使用英文，之后记住访客的选择。分享链接可用 [中文](https://carolcz0616-creator.github.io/?lang=zh) 或 [English](https://carolcz0616-creator.github.io/?lang=en) 指定显示语言。Hotel QA 引用保留原文。澳门 BI 仪表板和案例页由独立仓库维护，沿用同一语言选择，已打开的同源标签页也会同步。

## Steam 负评分析

[分析摘要](https://carolcz0616-creator.github.io/steam-reviews.html)介绍 44 款游戏的 79,243 条负评。[变量标注图](https://carolcz0616-creator.github.io/steam-reviews.html?lang=zh#design)说明发评时长与有用票数的取值。[每周选评](https://carolcz0616-creator.github.io/steam-reviews.html?lang=zh#weekly)可按负评量比较高票前 30 条与全量负评的玩家构成。[五张图表](https://carolcz0616-creator.github.io/steam-reviews.html#figures)支持放大，可切换 9、29、81 词的估计值。[Notebook 节选](https://carolcz0616-creator.github.io/steam-reviews.html#method)仅展示模型公式和百分比换算。更新结果时请同步检查首页、图表、正文与计算示例。首屏和方法节选提供同一份[中文版完整 Jupyter Notebook HTML](https://carolcz0616-creator.github.io/assets/steam/steam_review_analysis_zh.html)，内含代码和运行结果。下载文件保留原始字节，更新时同步核对两处文件大小。原始数据与可编辑的 .ipynb 文件保留在本地。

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
