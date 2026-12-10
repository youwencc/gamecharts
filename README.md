# gamecharts.cc — 全球游戏排行榜 · 新游100 · 今日史低

数据驱动、编辑策展的双语（中/英）游戏排行榜与史低价格索引站。
纯静态导出（Next.js `output: "export"`）+ JSON 数据文件 + Cloudflare Pages 定时重建。

## 快速开始

```bash
npm install
npm run build                # 产出纯静态 out/
node tools/serve-static.mjs  # http://localhost:4300 本地预览
```

> 双击 out/ 里的 HTML 看不到样式是正常现象（file:// 下绝对路径资源 404），必须走 HTTP 预览。

## 数据管线（RAWG 真实数据 + 真实封面）

先在 `.env` 配置 `RAWG_API_KEY`（免费申请：https://rawg.io/apidocs）：

```bash
npm run refresh-data -- --dry-run   # 校正既有 47 款：评分/日期/封面（预览）
npm run refresh-data                # 正式刷新 + 下载真实封面

npm run expand-catalog -- --count=100   # 扩容：从 RAWG 目录拉取真实游戏入库
npm run expand-catalog -- --count=50 --dry-run  # 预览候选，不写盘
```

- `refresh-data` 只校正既有条目（releaseDate / rawgRating / metacritic / coverImage），编辑撰写的中文点评绝不触碰；虚构条目自动跳过。
- `expand-catalog` 负责把游戏库做大（47 → 500+），新条目带 `【待编辑】` 标记等编辑补全中文点评。
- 本地直连 api.rawg.io 在国内网络常不可达，推荐在 CI 执行（见 `.github/workflows/weekly-refresh.yml` 每周一自动刷新）。

详细部署步骤（Cloudflare Pages 接入、域名、SEO、联盟合规）见 **[docs/deployment.md](docs/deployment.md)**；
内容规划见 [site-plan.md](site-plan.md)，竞品分析见 [competitors.md](competitors.md)。

## 目录结构

```
src/app/          页面路由（全部静态预渲染）
src/components/   客户端组件（心愿单为 localStorage 本地实现）
src/data/         games.json 等内容数据（静态导出的唯一数据源）
src/lib/          queries.ts 静态数据层 / i18n / constants
tools/            export-data / refresh-data / expand-catalog / serve-static
public/images/    封面图（covers/ 为 RAWG 下载的真实封面）
```
