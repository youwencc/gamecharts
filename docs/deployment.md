# gamecharts.cc 部署上线文档

> 2026-12-10 定稿。配套阅读：[site-plan.md](../site-plan.md)（内容与布局规划）、[competitors.md](../competitors.md)（竞品与盈利模式）。

## 1. 架构概览

原始规划（site-plan.md）假设 Astro 静态生成；实际实现为 **Next.js 16 纯静态导出**，达成同一目标架构：

```
RAWG API ──refresh──> src/data/*.json ──next build──> out/（138 个静态 HTML + sitemap.xml + robots.txt）
                                                          │
                                                          ▼
                                              Cloudflare Pages（每周定时重建）
```

- 全站零服务端：无数据库、无 /api、无 SSR；心愿单/评论等交互已本地化（localStorage）。
- 数据真源是 `src/data/*.json`（47 款游戏、榜单、折扣、博客、配置要求）；页面全部由它预渲染。
- 联盟跳转为直链 `deal.affiliateUrl`，不经过服务端 302。

## 2. 数据刷新管线（真实数据 + 真实封面）

站内当前的评分/日期/封面来自本地 PG 导出的种子数据；其中 28 款为真实游戏、19 款为虚构占位条目，封面存在互相复用（如 `cover-wukong.jpg` 被 4 款共用）。`npm run refresh-data` 用 RAWG 逐一校正：

```bash
# 1) 在 .env 配置 key（免费申请：https://rawg.io/apidocs）
RAWG_API_KEY=xxxxxxxx

# 2) 先预览（不写盘，不需要 key 之外的任何东西）
npm run refresh-data -- --dry-run

# 3) 正式执行：更新数据 + 下载真实封面到 public/images/covers/<slug>.jpg
npm run refresh-data

# 可选：只刷指定游戏
npm run refresh-data -- --only=black-myth-wukong,cyberpunk-2077-phantom-liberty
```

行为约定：

- 按 `titleEn` 在 RAWG **精确匹配**（`search_precise=true` + 名称全等比较），匹配不到（虚构条目）打印 `SKIP` 并保留原数据——不会污染真实条目。
- 更新字段仅限 `releaseDate / releaseYear / rawgRating / metacritic / coverImage`；编辑撰写的中文摘要、优缺点、榜单口径、折扣数据**绝不触碰**。
- 封面取 `background_image`，小于 5KB 视为坏图拒绝落盘；每请求间隔 350ms 适配 RAWG 限流（约 20k/月免费额度，47 款每次全量刷新仅耗 47 次调用）。
- Steam 在线人数、各商店价格不在 RAWG 范围内，维持编辑导入（后续如需自动化，可在 CI 追加 SteamSpy / IsThereAnyDeal 拉取，见 site-plan §数据管线）。

> 网络注意：本地直连 `api.rawg.io` 在国内网络常不可达（本机已验证超时）。本地执行需系统代理/TUN；**推荐在 CI 环境执行**（见 §4 定时重建，海外网络直连无障碍）。

### 2.1 游戏库扩容（47 → 500+ 款，真实游戏目录）

`npm run expand-catalog` 从 RAWG 目录榜单（默认按 Metacritic 降序）分页拉取**真实游戏**，
逐款补全详情并下载真实封面，写入 `src/data/games.json`。与 refresh-data 的区别：
refresh-data 只**校正**既有条目；expand-catalog 负责把库**做大**。

```bash
# 预览模式：列出将新增的候选，不写盘、不下载封面
npm run expand-catalog -- --count=50 --dry-run

# 正式扩容：一次新增 100 款（分多次跑直到目标规模，支持随时中断重跑）
npm run expand-catalog -- --count=100
npm run expand-catalog -- --count=100   # 已导入的自动跳过，不会重复

# 可选参数
#   --count=N      本次新增数量（默认 100）
#   --order=KEY    RAWG 目录排序：-metacritic（默认）| -added | -released
#   --min-meta=N   只收录综合分 ≥ N 的候选（如 --min-meta=70 过滤长尾低分）

# 扩容后重建（sitemap、游戏页、genre/platform 榜单自动包含新条目）
npm run build
```

行为约定：

- **去重双保险**：RAWG id 记录在 `src/data/rawg-imported-ids.json`（sidecar，勿手改），
  slug 与既有库比对；重复候选直接跳过，中断重跑安全。
- **真实字段**：releaseDate / rawgRating / metacritic（RAWG 无媒体分时按玩家分×20 估算，
  文档化约定）/ 收藏数（wishlistCount）/ 类型与平台映射到站点词表（constants.ts 的
  GENRES / PLATFORMS）；open-world、roguelike 从 tags 识别。
- **待编辑标记**：新条目的中文摘要、点评、优缺点为模板生成，全部带 `【待编辑】` 字样，
  编辑后台按此关键词检索即可找到待补全条目；`titleZh` 暂用英文名。
- **封面兜底**：真实封面下载到 `public/images/covers/<slug>.jpg`；下载失败或图片过小
  自动回退为同品类既有封面（不产生死链）。
- **估算字段**：steamPositivePct = 玩家分×20，steamCcu/增长率为 0（页面自动降级显示），
  待 Steam 数据源接入后由 refresh 类管线校正。
- 速率：每请求间隔 350ms；每款新游约耗 2 次 API + 1 次封面下载，500 款约 1600 次调用，
  RAWG 免费额度（约 2 万次/月）内可完成；建议 CI 分夜执行（每次 --count=100，连跑 5 晚）。

## 3. 本地构建与预览

```bash
npm run build                # 产出 out/（纯静态）
node tools/serve-static.mjs  # http://localhost:4300 预览（不要直接双击 out/ 里的 HTML，file:// 下绝对路径资源 404）
```

`.env` 中 `NEXT_PUBLIC_SITE_URL` 只影响 canonical / sitemap / robots 里的域名，本地预览无需改动。

## 4. 部署到 Cloudflare Pages

### 4.1 首次接入（约 10 分钟）

1. 代码推送到 GitHub 仓库（根目录即本仓库，无需 monorepo 配置）。
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git，选中仓库。
3. 构建配置：
   - Framework preset：`None`（或 Next.js，均可）
   - Build command：`npm run build`
   - Build output directory：`out`
   - Environment variables：
     - `NODE_VERSION` = `22`（Next 16 要求 ≥20.9）
     - `NEXT_PUBLIC_SITE_URL` = `https://gamecharts.cc`（**构建期注入**，决定 canonical/sitemap 域名）
     - `RAWG_API_KEY` = `<你的 key>`（供 §4.2 定时刷新使用）
4. 首次部署完成后，`https://<project>.pages.dev` 即可访问 138 个页面。

### 4.2 定时重建（数据每周自动刷新）

Pages 只在 git push 时构建，定时刷新用 **GitHub Actions cron** 闭环：

```yaml
# .github/workflows/weekly-refresh.yml
name: weekly-refresh
on:
  schedule:
    - cron: "0 3 * * 1"   # 每周一 03:00 UTC（北京 11:00）
  workflow_dispatch: {}
permissions:
  contents: write
jobs:
  refresh:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run refresh-data
        env:
          RAWG_API_KEY: ${{ secrets.RAWG_API_KEY }}
      - run: |
          git config user.name "data-bot"
          git config user.email "bot@gamecharts.cc"
          git add -A src/data public/images/covers
          git diff --cached --quiet || git commit -m "chore(data): weekly RAWG refresh"
          git push
```

push 后 Pages 自动重新构建上线。数据无变化时 `git diff --cached --quiet` 跳过提交，不触发无意义构建。

（备选：Actions 内 `npx wrangler pages deploy out/` 直传，用 `CLOUDFLARE_API_TOKEN`；适合不想让数据提交进 git 的场景。）

## 5. 域名与 SEO 上线

1. 注册 `gamecharts.cc`（截至 2026-12-09 尚未注册），接入 Cloudflare 托管 DNS。
2. Pages 项目 → Custom domains → 绑定 `gamecharts.cc` 与 `www`（自动签发证书）。
3. 内置 SEO 设施已就绪，无需额外工作：每页独立 canonical、`sitemap.xml`（91 URL）、`robots.txt`（屏蔽 `/admin`、`/api/out/`）、watchlist 页 `noindex`、游戏详情页 JSON-LD（VideoGame + Offer）与本地封面 OG 图。
4. 上线后动作：Google Search Console 与 Bing Webmaster 提交 `https://gamecharts.cc/sitemap.xml`；每周重建会刷新 sitemap `lastmod`，配合 cron 形成抓取信号。
5. 验证正式域名生效：`curl -s https://gamecharts.cc/sitemap.xml | grep -c gamecharts.cc`（应返回 91）。

## 6. 变现与合规清单（对照 competitors.md §行动清单）

- 联盟链接：页面已直链 `affiliateUrl`；商店入驻联盟计划后把真实参数写入 `deals.json` 即生效，无需改代码。
- 披露：页脚「数据来源与联盟披露」块已固定展示，符合各联盟计划披露要求，勿删。
- 口径公正：编辑榜（editorial）与数据榜（top-100/new-100）字段分离，改数据只动 JSON，编辑口径只在 i18n/文案层，两者不互相覆盖。

## 7. 上线前检查清单

- [ ] `npm run typecheck` 与 `npm run build` 全绿
- [ ] `npm run refresh-data -- --dry-run` 输出符合预期（真实条目有变更、虚构条目 SKIP）
- [ ] `out/` 138 个 HTML、`sitemap.xml`、`robots.txt` 齐全
- [ ] 抽查 `out/games/black-myth-wukong.html`：canonical、og:image（本地封面）、JSON-LD 均指向正式域名
- [ ] 环境变量三件套已配置：`NODE_VERSION` / `NEXT_PUBLIC_SITE_URL` / `RAWG_API_KEY`
- [ ] 自定义域证书生效，`https://gamecharts.cc` 与 `www` 均 200
- [ ] Search Console / Bing 提交 sitemap 完成
