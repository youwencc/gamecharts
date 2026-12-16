---
name: gamecharts 内容管线与发布
description: gamecharts.cc 游戏数据收集→内容生成→构建→发布上线全流程。Steam 免 key 采集游戏事实与社区评论、反同质化内容合成、静态导出本地验证、GitHub API 嫁接发布与 CI 流水线触发、线上验证。含本机代理、RAWG key、Steam 反爬的已验证绕行方案。
when: 触发词：补充游戏数据、采集游戏介绍、回填玩家评论、游戏库扩容、数据回退/截断恢复、嫁接发布、graft 部署、触发 CI 流水线、富媒体评分报错、gamecharts 数据/部署。凡 gamecharts 工作区里「收集/整理/上线」类任务先读本技能。
---

# gamecharts 内容管线与发布

## 目标

一条命令链跑通：外部数据采集 → 站内内容合成（反同质化）→ 本地构建验证 → 发布上线（CI 或 API 嫁接）→ 线上验证。所有命令在 gamecharts 仓库根执行；脚本默认从自身位置向上找仓库根。

## 步骤

### 0. 环境前置（每次先核对）

- 本机直连 api.rawg.io / store.steampowered.com 常不可达：统一走代理 `socks5h://127.0.0.1:10808`（v2rayN；curl 加 `-x socks5h://127.0.0.1:10808 --ssl-no-revoke`，node 用 undici ProxyAgent 或直接 spawn curl）。
- RAWG_API_KEY 在 `.env`，CI 端可能 401（失效/额度尽）——采集前先用一条 `GET /api/games?key=...&page_size=1` 验活，401 就换免 key 源（本技能全部免 key）。
- GitHub 操作用 `gh` CLI（已登录）；发布动作见第 5 步。

### 1. 采集游戏事实（Steam 免 key，介绍素材）

```bash
node tools/gamecharts-content-pipeline/scripts/enrich-facts.mjs --limit=5   # 先小样验证
node tools/gamecharts-content-pipeline/scripts/enrich-facts.mjs             # 全量增量续跑
```

- 输入 `src/data/games.json`（按 titleEn 经 storesearch 解析 appid → appdetails 拉 schinese 简介+特性+语言+成就）。
- 产出：`tmp/enrich-state.json`（增量状态，断点续跑）+ `ai_temp/steam-detail/<slug>.html`（原始详细介绍，仅作素材，禁止逐字上线）。
- 速率 1.2s/款，603 款约 25 分钟；`ok / noSteam / fail` 三计数，noSteam 是 storesearch 搜不到的（多为非 Steam 游戏），不重试。
- 玩家评论采集（Pass B）：`appreviews` JSON API 已全面反爬（本机 302、CI 403、浏览器 fetch 同样被劫持），**唯一活口是 Steam 社区评论页** `steamcommunity.com/app/{appid}/reviews/?browsefilter=mostfun&filter_language=schinese`——curl 只能拿到 JS 空壳，必须 playwright 渲染后从 DOM 提取（卡片 class：`apphub_UserReviewCardContent` / `reviewInfo` / `apphub_UserReviewCardStats`，正文+赞数+时长+日期齐全）。

#### 1a. 截图获取与恢复（三渠道，按优先级）

游戏截图落在 `public/images/screenshots/<slug>-<rawgId或steamShotId>.jpg`，路径写进 games.json 的 `screenshotsJson`。**数据里的路径没有对应 jpg = 线上 404**，两者必须同步交付。

1. **RAWG 渠道**（原管线，需有效 key）：`node tools/backfill-screenshots.mjs`——CI 每周刷新自动跑；key 401 时该步空转（见易错点）。
2. **git 历史恢复**（图曾被提交后被误删时首选，免下载）：被删文件还在删除提交的父 tree 里，按 path 逐个拉 raw blob 还原（脚本模式见 `scripts/restore-deleted-files.mjs`：`gh api commits?path=<dir>` 定位删除提交 → 取 parent tree → 逐 blob `git/blobs/<sha>` base64 还原）。2026-12-11 提交 07337c36 一笔删了 294 张截图（`git add -A` 把本地缺失连带成远端删除），1950 张全量靠此法恢复。
3. **Steam appdetails 渠道**（免 key 补缺，仅限有 appid 的游戏）：`node tools/gamecharts-content-pipeline/scripts/backfill-steam-shots.mjs`——读 enrich-state 的 appid → appdetails `screenshots[].path_full`（1920×1080）→ 下 5 张进 screenshots 目录 + 把路径补进 games.json 快照。从没下过图的游戏里 77 款走此渠道；29 款无 appid（主机独占/未发售）只能等 RAWG key。

   ⚠️ 打补丁必须用**远端 games.json 快照**（如 tmp/remote-games.json，32 字段完整版），嫁接前先 `gh api commits?path=src/data/games.json` 核对快照后远端没再被 CI 更新——本地 src/data/games.json 只有 519 款，永远不可用于嫁接。

### 2. 内容合成（反同质化四原则）

1. 三块信息分离：游戏介绍=事实（是什么）；玩家评价=体验（UGC 原声+赞数+时长+日期，标「来源：Steam 社区评测」）；编辑评价/雷达图=判断（已有）。同质化根源是三块复述同一份营销文案。
2. 介绍禁止逐字搬运 Steam detailed_description（全网几千站都在贴，跨站重复会被去重）：采集事实 → 织入站内独有数据（Steam 在线峰值、好评率、时长、五维雷达）→ 站进口径生成；句子模板按题材分支轮换，模板占比 <50%。
3. 评论用真实 UGC 引用（天然唯一+freshness），不新增伪造 Review schema；结构化数据沿用 aggregateRating + FAQPage。评论四条硬规则：① 每游戏最少 3 条（不足 3 条的游戏整个评论区块不放，不凑水评）；② 每条评论只保留原文前 800 字，超出截断加省略号——永不出现人工概括/注释性文字（如「讲XX风波的长评」这类括号说明绝对禁止）；③ 署名固定「来源：Steam 社区评测」，不加授权声明等冗词；④ 元数据带赞数+时长+发布月份，按赞数降序取前 3-5 条。
4. 上线前查重：每段生成文案与 Steam 原文及站内其他页做 8-gram 重合检测，超阈值重写。

### 3. 数据接入

- 新数据模块照 `src/data/game-specs.ts` 的模式：`<name>.json`（键=games.slug）+ 同名 `.ts` loader（interface + getBySlug）。
- 详情页读取一律经 `src/lib/queries.ts`；全站数值修正（如评分钳制）放 `src/data/content.ts` 加载层，一处生效全站。
- 类型统一 import 自 `@/db/schema`；中英文案走 `src/lib/i18n.ts`，不在组件硬编码双语分支。

### 4. 本地验证（三绿才发布）

```bash
npm run typecheck   # tsc --noEmit
npm run build       # 仅中文静态导出 out/，约 616 页
node tmp/scan-all-ratings.mjs   # 或同类扫描脚本：全量页面内容抽查
```

- 构建日志里 enhanced-resolve「Can't resolve 'tailwindcss' in 'D:\code'」是解析器噪音，产物 CSS 完整即忽略。
- 构建必须走 npm run build（turbopack.root 钉住本目录），裸跑 npx next build 会解析到父目录 tailwind。

### 5. 发布（两条路，按改动类型选）

**路 A：CI 流水线**（数据类改动首选——CI 自己刷数据+重建榜单+双构建+部署）

```bash
gh api repos/youwencc/gamecharts/actions/workflows/gamecharts-pipeline.yml/dispatches \
  --input <(echo '{"ref":"master","inputs":{"expandCount":"0"}}')   # expandCount=N 则顺带扩容 N 款
node tools/gamecharts-content-pipeline/scripts/poll-run.cjs <runId> 60
```

- run id 从 `GET /actions/runs` 的 JSON 取完整数字（gh run list --template 输出科学计数法会吞尾 0）。
- 全链 30-50 分钟；用 jobs 步骤列表判断是否真卡死（Steam 回填步天然慢，updated_at 停 10 分钟内属正常）。

**路 B：API 嫁接**（代码/配置类改动，或本地有 CI 没有的数据修复时）

```bash
node tools/gamecharts-content-pipeline/scripts/graft-deploy.mjs \
  --files "tmp/games-merged.json:src/data/games.json,src/lib/queries.ts:src/lib/queries.ts" \
  --message "feat: ..." --dispatch   # --dispatch 后自动触发 CI 构建部署
```

- **二进制/大量图片文件**：blob API 单文件上限 100MB，jpg 直接按 base64 上传即可（1950 张截图实测单次 tree 可承载）；一次性嫁接数百个文件时脚本里逐 blob 串行上传，GitHub API 限速下约 15-20 分钟，放 background 跑。

- **铁律**：base_tree/parent 必须取远端实时 HEAD（脚本已封装）；只传本次目标文件，严禁携带 src/data 大 JSON（除非文件内容就是本次修复的合并产物）——2026-12-12 嫁接#1 带旧 games.json 把远端 603 款截断成 519。
- dispatch 返回 204 空 body，脚本 json() 抛 SyntaxError 但请求已生效——先 GET runs 核实再补发。
- 本地与远端 git 历史无关（no merge base），普通 push 必拒，不要尝试 rebase/merge。

### 6. 线上验证

```bash
node tools/gamecharts-content-pipeline/scripts/poll-run.cjs <runId> 60   # 等部署完成
curl -sS --ssl-no-revoke -x socks5h://127.0.0.1:10808 -o /dev/null -w "%{http_code}" https://gamecharts.cc/<目标页>
```

- 抽查目标页 200 + 关键内容在产物里（grep 新字段/新标签）；大文件（sitemap 550KB）直连会截断报假错误，走代理。
- Google 富媒体红线：aggregateRating ≥3.5（0.00 视为无评分，钳到 3.5），修复方式见 `src/data/content.ts` 的 clampRawgRating 先例。

### 7. 台账

`docs/task/<YYYY-MM-DD>-<任务名>.md` 六字段（状态/目标/改动/验证/遗留/风险），小节 `## 任务名 ✅/🔄`，同步更新目录与计数。

## 易错点（真实踩坑，一条一行）

- git 全局代理 socks5h://127.0.0.1:10808 常年不在线：git 推送加 `-c http.proxy= -c http.https://github.com.proxy=` 绕过；下载大文件反而要显式走该代理。
- curl 走代理报 CRYPT_E_REVOCATION_OFFLINE：加 `--ssl-no-revoke`。
- Steam appreviews API 三通道全灭（本机 302/CI 403/浏览器内 fetch 也劫持）→ 社区评论页 playwright DOM 是唯一活口；curl 抓社区页只有 JS 空壳。
- storesearch/appdetails 免 key 且稳定（走代理）；appdetails 先 schinese 后 english 双试。
- RAWG key CI 端 401 时 refresh/expand 步骤空转不报错（added=0），日志里只有一行 FAIL——触发 CI 后必须看 expand 步骤日志确认 added>0。
- workflow dispatch 的 204 空 body 会崩 json() 解析但请求已生效。
- cmd 内联 node -e 复杂逻辑引号地狱：一律写脚本文件跑；`for %%f` 批量循环在 cmd 直接报错，用 node 循环替代。
- PS/PowerShell 批量处理含中文文件会 GBK 乱码：一律 node。
- 嫁接提交后远端 HEAD 前移：每次嫁接前重取 HEAD（脚本已封装），否则 422。
- CI 的 job logs API 可能返回空 body，用 `gh run view <runId> --job <jobId> --log` 替代。
- git blob 恢复图片：`gh api git/blobs/<sha>` 返回的是 JSON（`{"sha":..,"content":"<base64>"}`）——必须 JSON.parse 后只取 `.content` 解码；把整个响应体当 base64 解不会报错但产出垃圾字节（`{"sha":"` 恰好都是合法 base64 字符），文件头变成 b216… 非 ffd8ff。重跑前先删坏文件（魔数 ffd8ff 校验），脚本带 existsSync resume 跳过好文件。
- 长任务后台跑：run_command background=true + command_wait；sleep 硬等与 Atomics.wait 均无效，轮询用 setTimeout promise。
- SEO metadata 双源错配：静态 `export const metadata`（中英混合字符串）在 en 镜像原样输出中文——metadata 层必须像组件层一样按 `NEXT_PUBLIC_LOCALE` 分叉（IIFE 或 generateMetadata 内 isEn）；603 个详情页曾因此英文站标题全中文。
- layout `title.template` 会给每页 title 追加 `| gamecharts`：页面 title 已自带品牌词时必须用 `title: { absolute: ... }`，否则出现「… | gamecharts | gamecharts」双品牌词（线上实锤过）。
- hreflang 不要写在 layout 全局：静态导出下每页必须经 `alternates.languages` 输出自身语言对（`src/lib/canonical.ts` 的 languageAlternates），全局写法会把所有页面的语言 alternate 指向首页。
- git 历史恢复图片：被删 blob 用 `gh api git/blobs/<sha>`（base64）还原，比 raw.githubusercontent 稳（不走代理、无单 IP 限速）；每 blob 之间 sleep 200-300ms 防 403。

## 验证

```bash
node tools/gamecharts-content-pipeline/scripts/enrich-facts.mjs --limit=2
# 预期：done. ok=2 ...，tmp/enrich-state.json 新增 2 键含 appid/short/hasSimplifiedChinese
node tools/gamecharts-content-pipeline/scripts/graft-deploy.mjs --files "src/lib/constants.ts:src/lib/constants.ts" --message "dry run" --dry-run
# 预期：打印 blob 计划与远端 HEAD，不产生任何写操作
node tools/gamecharts-content-pipeline/scripts/poll-run.cjs 49061631260 30
# 预期：立即输出 completed success（历史 run）
```
