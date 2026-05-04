# Zotero Citation Network Visualizer

项目地址：https://github.com/pauloking/zotero-citation-network

---

## 1. 核心痛点

做文献综述时，最头疼的问题是：这些论文之间到底谁引用了谁？

传统做法是手动打开每篇论文的 Google Scholar 页面，一篇一篇看引用关系。当你的文献库有几十上百篇论文时，这个工作量非常大，而且很容易遗漏关键的引用链条。

这个插件解决的就是：自动分析你 Zotero 文献库中的论文，批量获取它们之间的引用关系，然后用网络图可视化呈现出来。

让你一眼看到：
- 哪些论文是核心节点（被引用最多）
- 哪些论文之间有直接的引用关系
- 研究脉络的整体结构

---

## 2. 核心逻辑流

这个插件**不包含长链推理，也不包含多 Agent 协作**。它是一个单次执行的工具型插件，逻辑很直接：

```
选中文献 → 提取元数据 → 查询 Semantic Scholar API → 构建图 → 渲染可视化
```

具体流程：

1. 用户选中若干论文
2. 提取每篇论文的 DOI、标题、作者、年份
3. 用 DOI 批量查询 Semantic Scholar API（获取每篇论文的 citations 和 references）
4. 匹配出文献库内论文之间的引用关系
5. 用 Cytoscape.js 构建网络图（节点 = 论文，边 = 引用关系）
6. 弹出新窗口，渲染交互式网络图（支持点击查看详情、切换布局、缩放拖拽）

技术栈：
- Zotero 9 插件框架（bootstrap.js + XUL）
- Semantic Scholar API（免费，无需认证）
- Cytoscape.js（前端网络图渲染库）

没有用到 AI 推理、没有 LLM、没有多 Agent。就是一个纯粹的数据获取 + 可视化工具。
