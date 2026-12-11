// Cross-project universal copy rules (supersedes the earlier gamecharts-scoped draft).
rules_save([
  {
    scope: "all generated content: UI copy, titles, badges, comments, README, docs, commit messages",
    confidence: 95,
    evidence: [
      "gamecharts 项目 2026-12-11：用户两次点名删除「编辑原创改写」「原创策展」类徽章，随后全站清理 11 处同类表述",
      "用户明确要求做成跨项目通用规则，非单项目文案修补",
    ],
    text: "所有 AI 生成内容（UI 文案/标题/徽章/代码注释/README/文档/commit message）禁用自我标注：不写内容出自谁手、经过何种加工（中文「编辑原创改写/原创策展/数据打底/AI生成整理」，英文「Curated/Original Curation/Hand-crafted」）。标题直接命名内容本身，不叠加来源或工艺徽章。",
  },
  {
    scope: "all generated content",
    confidence: 93,
    evidence: ["「拒绝买榜与裸机翻」改「排序口径全程公开」获用户认可（gamecharts 2026-12-11）"],
    text: "禁辩护句与括号贬注：不假设不存在的指控（「拒绝XX」「不做XX」「告别XX」「No clickbait/Zero fluff」），不用括号补注贬损（「（拒绝机翻薄页）」）。改为可验证的事实承诺：数据来源、更新频率、口径公开。",
  },
  {
    scope: "all generated content",
    confidence: 92,
    evidence: ["「附 200+ 字原创中文编辑点评」被用户点名删除"],
    text: "禁过程炫耀：不以生产投入量为卖点（「200+ 字」「历时三月」「覆盖 50+ 数据源」「Hand-verified」）。只写读者得到什么。",
  },
  {
    scope: "all generated content",
    confidence: 90,
    evidence: ["「开放数据打底 + 原创中文编辑点评 + 透明可引用」三连口号已改写为自然事实句"],
    text: "禁口号句式、拔高词与空洞修饰：「A + B + C」三连口号、「策展平台/数据驱动型引擎/一站式生态/赋能」、「极致/海量/精心/重磅/神器/Ultimate/Seamless/Robust」——删掉后句意不变的程度词一律删；描述句用「数据来源 + 提供什么 + 更新频率」主谓宾事实句；性能规模用具体数字。",
  },
  {
    scope: "post-generation self-check",
    confidence: 92,
    evidence: ["gamecharts 清理后对 out/ 产物 grep 11 词残留 0 的验证流程已跑通"],
    text: "生成含文案的代码后收尾自查：grep 词表（打底|策展|原创改写|原创撰写|编辑原创|拒绝|不被背刺|数据驱动型|赋能|极致|精心|重磅|Curated|Curation|Zero fluff|Ultimate|Seamless），命中项逐一判断删后是否损失信息、无损失即删；build 后对产物复查残留 0。例外：合规披露（联盟/AI 内容标注等法定要求）、用户点名的品牌叙事、引用原文不受限。",
  },
]);
