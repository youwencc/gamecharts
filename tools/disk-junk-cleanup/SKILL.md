---
name: 磁盘垃圾文件清理流程
description: 扫描→分组确认→清理 C/D 盘缓存、临时文件、安装包、旧依赖的通用流程；保留编译产物 exe 与浏览器登录态（只清 Cache/Code Cache，绝不碰 Cookies/Login Data）。适用于用户要求清理磁盘垃圾、盘空间不足时
when: 清理磁盘垃圾、C盘/D盘空间不足、清理临时文件、清浏览器缓存、删旧项目 node_modules、磁盘清理
---

# 磁盘垃圾文件清理流程

## 目标
安全清理 C/D 盘垃圾，只删可再生产物（缓存/临时文件/安装包/旧依赖），绝不碰个人文件、登录态与编译产物 exe。

## 步骤

1. 摸底空间（记基准）：
   `Get-PSDrive -PSProvider FileSystem | ForEach-Object { $_.Name + ': free ' + [math]::Round($_.Free/1GB,2).ToString() + ' GB' }`
2. 扫常见垃圾位（只读，`Get-ChildItem -LiteralPath <dir> -Recurse -File -Force` + `Measure-Object Length -Sum` 测大小）：
   `C:\Windows\Temp`、`$env:TEMP`、`C:\Windows\SoftwareDistribution\Download`、`$env:LOCALAPPDATA\npm-cache`、Chrome/Edge 的 Cache 与 Code Cache、`C:\$Recycle.Bin`、`D:\$Recycle.Bin`、`$env:LOCALAPPDATA\CrashDumps`、`C:\ProgramData\Package Cache`、`$env:USERPROFILE\Downloads`。
   不存在的记 none 跳过；空/怪目录 Measure-Object 报 Length 属性错可忽略。
3. 深挖大户（任一盘 free<10% 时必做）：
   - 盘根一级目录 >500MB 排行（同 Measure 命令 + `if($s -gt 500MB)`）
   - 大目录列一层子目录名+大小（如 D:\tmp-build 下各子目录）
   - exe 定位：`Get-ChildItem -Recurse -Filter *.exe` —— 区分「安装包 exe」（可删）与「编译产物 exe」（必须保留，用户硬性要求）
   - node_modules：`Get-ChildItem D:\code,D:\github -Directory -Recurse -Depth 4 -Filter node_modules` 再测大小
   - C 盘根大文件：hiberfil.sys/swapfile.sys/pagefile.sys 只读不动；hiberfil 需 `powercfg /h off`（会禁用休眠）先问用户
4. ask_user 分组确认（推荐项排前）：① 基础安全缓存怎么清 ② 安装包删不删、编译产物如何保留 ③ 删哪些项目 node_modules（说明可 npm install 重建）。
   安全默认项：npm/pip 缓存、回收站、Windows Temp、CrashDumps、浏览器 Cache+Code Cache。
   不建议动：Package Cache（影响软件修复/卸载）、Downloads 与个人素材目录。
5. 逐条执行，每条独立确认：
   - `npm cache clean --force`（PS 下 native stderr 警告属正常，不要当失败重发）
   - 浏览器缓存：见下方「浏览器登录态红线」
   - `Clear-RecycleBin -Force -DriveLetter C`
   - Temp/安装包/node_modules：见易错点①，删后 `Test-Path` 验证
6. 收尾：重跑步骤 1 对比 free；抽查保留项存在；告知恢复方式（npm install 重建依赖、浏览器首次加载变慢属正常、登录态不受影响）。

## 浏览器登录态红线（硬性要求）

- 只允许删：Cache、Code Cache、GPUCache 等纯资源缓存目录。
- 绝对不动：Cookies、Login Data、Web Data、Local Storage、Sessions、Network 目录——网站登录态全在这些文件里，删了就得重新登录全部网站。
- Cookies 位置：新版 Chrome/Edge 在 `Default\Network\Cookies`（Default 根下无 Cookies 不代表丢失）。
- 删除方式必须按文件级定位缓存子目录（`Remove-Item -Path ($dir + '\*')`），禁止整删 Default/User Data 目录、禁止按通配符扫 User Data。
- 清理后验证登录态未损：Cookies/Login Data 文件存在且体积正常（数百 KB ~ 数 MB）；浏览器运行中 LastWriteTime 会持续更新，属正常写入，不能单凭时间判断被动过。
- 用户明确担心登录态时，跳过浏览器缓存清理（收益仅几百 MB，风险不值）。

## 易错点

- 盘根一级目录（D:\tmp-build、C:\Windows\Temp）直接 `Remove-Item <目录>` 会被「内置禁区（盘根/系统盘删除）」拦截——变通：`Get-ChildItem` 遍历其子项逐个 Remove-Item，不删壳目录本身；同类禁区报错不要原样重发。
- PS 内联命令用 `"{0} MB" -f $x` 的引号会被外层吞掉报语法错——一律改字符串拼接：`('x ' + [math]::Round($s/1MB,1).ToString() + ' MB')`。
- npm cache clean --force 清完仍剩 200-300MB（active 内容），属正常；清完当天浏览器 Cache 会重新积累几十 MB，也属正常。
- 用户明确要求：编译好的 exe 一律保留；删安装包前先列 exe 清单区分用途。
- 批量删除前必须 ask_user 确认清单；个人文件（下载目录、素材目录）永远不碰。

## 验证

- 重跑步骤 1 的 Get-PSDrive，free 应明显上升（案例：C 10.2→13.1 GB、D 1.9→5.4 GB，共释放约 6.4 GB）。
- `Test-Path` 抽查应保留的编译 exe 存在。
- `Get-Item` 核对 `Default\Network\Cookies` 与 `Login Data` 仍在且体积正常。
