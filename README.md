# dsh-arxiv-digest

DeepSeek Harness 面板插件：在左侧栏打开「arXiv 日报」，按领域树和关键词筛出当天的新论文，一键抓取并写进笔记库。

## 功能

- **左栏入口**：侧栏多一个 arXiv 图标，点开是整屏面板，和「插件」「定时任务」同级。
- **领域树配置**：按 arXiv 官方分类树（8 个组 / 155 个分类）勾选，物理组还有归档层；每个领域单独配关键词权重。
- **时间窗口可配**：今天 00:00 起（默认）、最近 24 / 48 小时、最近 N 天。
- **抓取与筛选**：按分类拼 `cat:` 查询、按提交时间倒序，标题命中权重 ×2，摘要命中 ×1，低于阈值丢弃，跨领域去重。
- **落盘**：`YYYY-MM-DD.md` 日报 + `_候选/YYYY-MM-DD.json` 原始数据 + `index.md` 索引表。
- **英文原文**：摘要保留英文，不做机器翻译（后续可加）。

## 安装

插件以「本地 bundle」形式安装：

```bash
# 在 DeepSeek Harness 里执行（插件页 → 添加插件 → 选择这个目录）
dsh plugin add <本目录>
```

或者在 Plugins 页面用「添加插件」选中本目录。安装后左栏出现图标，无需重启。

## 目录结构

```
.
├── index.js            # Host 半：抓取、筛选、写盘、本地 HTTP API
├── client.js           # Client 半：左栏图标 + 主面板
├── cordis.patch.yml    # bundle patch，声明插件行与 notesRoot
├── lib/
│   ├── arxiv.js        # arXiv API 抓取、Atom 解析、打分、时间窗口
│   ├── taxonomy.js     # arXiv 官方分类树
│   └── store.js        # 配置读写、笔记文件渲染
├── locale/{zh,en}.json # 插件页显示名与描述
├── docs/DETAIL.md      # 插件详情页
└── icon.svg
```

## 运行方式

安装型插件的浏览器半不能直接调用 Host 半（`host.call` 只对动态插件开放），所以两侧通过一条本地 HTTP 路由通信：

- `GET  /arxiv-digest/api/state?day=YYYY-MM-DD` 读取配置、分类树与当天数据
- `POST /arxiv-digest/api/refresh` 执行抓取
- `POST /arxiv-digest/api/config` 保存配置

## 配置

`cordis.patch.yml` 里只有一项：

| 字段 | 说明 |
| --- | --- |
| `notesRoot` | 笔记目录的绝对路径，抓取结果写到这里 |

其余配置（领域、分类、关键词、窗口、阈值）都在 `<notesRoot>/arxiv_config.json`，面板里改。

## 限制

- 只抓取不翻译，摘要为英文原文。
- arXiv 在美东时间 20:00（北京时间次日 09:00）公布一批，周五、周六不公布，所以早上太早或周末刷新可能是空的。
- 每个领域之间间隔 3 秒请求，领域多时一次刷新要十几秒。
- 需要能访问 `export.arxiv.org`。
