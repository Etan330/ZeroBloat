<div align="center">

# ZeroBloat（零臃肿）

**你的 AI 并没有变笨，它只是被越来越乱、彼此打架的旧规则拖垮了。**

一个 **Agent Skill** + 零依赖、纯只读的全机扫描器，覆盖 **Claude Code、Codex、Cursor、Antigravity 等 40+ 种 AI 编程工具**——自动发现、无损瘦身、增量吸收、私有 GitHub 同步。

[![CI](https://github.com/Etan330/ZeroBloat/actions/workflows/test.yml/badge.svg)](https://github.com/Etan330/ZeroBloat/actions/workflows/test.yml)
[![版本](https://img.shields.io/badge/release-v0.2.2-2563eb.svg?style=flat-square)](https://github.com/Etan330/ZeroBloat/releases/tag/v0.2.2)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-45%20行-7c3aed.svg?style=flat-square)](skills/zerobloat/SKILL.md)
[![支持 Agent](https://img.shields.io/badge/支持%20Agent-40%2B-0f172a.svg?style=flat-square)](#orca-式全机自动发现40-工具)
[![零依赖](https://img.shields.io/badge/零依赖-0-16a34a.svg?style=flat-square)](#仓库结构)
[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg?style=flat-square)](LICENSE)

[English](README.md) · **简体中文**

</div>

<p align="center">
  <img src="assets/banner.jpg" alt="ZeroBloat — 覆盖 40+ AI Agent 的 Agent Skill 与纯只读扫描器" width="100%">
</p>

```text
ZeroBloat · Full-Machine Agent Audit
────────────────────────────────────────────────────────
Home       /Users/you
Tokens     [████████████████████] 10,269 / 4,000 est. (257%)
Inventory  54 unique skills · 5 rules · 8 protected skipped
           rules=5,206  skillIndex=5,063  logs=52 files/30d

Detected Agents (14)
  Agent                   Signals         Mode       Active  Legacy  Rules
  Shared Hub (~/.agents)  config          universal      54       0      3
  Claude Code             config+cli+app  siloed         54       0      0
  Codex                   config+cli      universal      54       0      1
  Antigravity             config+app      siloed          3       0      1
  Antigravity CLI         config          universal      54       3      0
  Gemini CLI              config          universal      54       0      0
  Cursor                  config          universal      54       0      0
  Trae                    config          siloed          0       0      0
  Trae CN                 config+app      siloed          0       0      0
  OpenCode                config          universal      54       0      0
  OpenClaw                config          siloed          0       0      0
  GitHub Copilot          config          universal      54       0      0
  CodeBuddy               config          siloed          0       0      0
  Orca (Orchestrator)     config+app      universal       0       0      0

Diagnostics
    0  Exact duplicates
    0  Name collisions
    0  Legacy leftovers
    1  Namespace crowding
         · 15 links -> ~/.agents/skills/content-suite/skills
    2  Description overlaps
         · subagent-driven-development <-> using-git-worktrees (0.182)
         · receiving-code-review <-> test-driven-development (0.174)
   48  Oversized files/desc
         · academic-research-suite (skill: 595 > 150)
         · academic-research-suite (description: 911 > 500)
         · agent-browser (skill: 539 > 150)
    0  Frontmatter issues
   52  Broken symlinks
         · work-approval -> ../../.agents/skills/work-approval
         · work-apps -> ../../.agents/skills/work-apps
         · work-attendance -> ../../.agents/skills/work-attendance
    0  Dead local paths
   27  Privacy alerts (high=27)
         · [high] Hardcoded user home path (/Us***u/) @ ~/.agents/skills/frontend-slides/SKILL.md:400
         · [high] Hardcoded user home path (/Us***u/) @ ~/.agents/memory.md:22

────────────────────────────────────────────────────────
Status: BLOATED  brokenSymlinks=52 · namespaceCrowding=1 · oversized=48 · highPrivacyAlerts=27 · alwaysOnTokens=10269>4000
Next:   Review high-severity privacy alerts before sharing or pushing.
Note:   Read-only scan. Session-log usage hints are advisory only.
```

> *以上是一台真实多 Agent macOS 工作站运行 `scan.mjs --no-project` 的脱敏输出（用户名与私密链接名已替换）——消耗 0 个 LLM token，不改任何文件。报告会自动遮盖技能名、描述、路径和诊断信息中命中的敏感内容。*

---

## 为什么需要 ZeroBloat？

每装一个新 Skill、每抄一段 `CLAUDE.md`、每换一个新 Agent，下面三个问题就会悄悄恶化：

1. **看不见的常驻上下文税**：全局规则和每个 Skill 的名称与描述，每次开会话都在加载，还没说话就先吃掉一截上下文。
2. **多工具割裂与规则打架**：有的 Agent 读 `~/.agents/skills`，有的只认自己的目录，旧目录里还残留着过期副本，互相覆盖冲突。
3. **只进不出的单向发胖**：每次看到好文章或新 Skill 就直接塞进去，从来没有机制把重复合并掉、把真正的新增融进去。

ZeroBloat **直接装进你已经在用的 Agent 里完成这件事**——不造新运行时，不另配 API Key，也不在后台偷偷改你的文件。

---

## 五步闭环

```mermaid
flowchart LR
    D["1. 发现<br/>40+ 工具，三信号扫描"] --> S["2. 瘦身<br/>不打折扣 + 隔离回滚"]
    S --> A["3. 吸收<br/>只提净增，拒绝发胖"]
    A --> Y["4. 同魂<br/>私有 GitHub 脱敏同步"]
    Y --> T["5. 触发<br/>只读定期巡检"]
    T -. "超阈值提醒" .-> D
```

| 阶段 | 做什么 | 手册 |
|---|---|---|
| **发现（Discover）** | 用三信号（配置目录 + `PATH` 可执行文件 + macOS `.app`）自动扫出本机所有 Agent，区分通用目录（`~/.agents/skills`）与独立目录，输出臃肿体检单。 | [discover.md](skills/zerobloat/references/discover.md) |
| **瘦身（Slim）** | 定位重复、同名冲突、旧目录遗留、包目录拥挤、中英文描述重叠、死路径与超长规则；修改前强制走**不打折扣核对单**，先备份、用隔离区代替硬删。 | [slim.md](skills/zerobloat/references/slim.md) |
| **吸收（Absorb）** | 给它新文章、链接或同类 Skill，先拆成原子规则做逐条 Delta 对比，再从**拒绝 / 增量补丁 / 替代 / 新建**中选最小动作。 | [absorb.md](skills/zerobloat/references/absorb.md) |
| **同魂（Sync）** | 在 `~/.zerobloat/vault/` 维护唯一真相源，托管到你的**私有 GitHub 仓库**；推送前用 `--vault-only` 过脱敏门禁，按本机 Agent 防循环投影并自动备份。 | [sync.md](skills/zerobloat/references/sync.md) |
| **触发（Triggers）** | 三层触发：自然意图、关键节点事件（装新 Skill / 换新模型 / 换电脑）、以及**严格只读**的定期巡检（支持 Antigravity `/automation`、macOS `launchd`、`cron`）。 | [triggers.md](skills/zerobloat/references/triggers.md) |

---

## 快速开始

### 方式一：零安装先跑一次只读扫描

克隆固定版本标签后运行只读扫描器，不创建任何软链接、不改任何配置 *（需要 Node.js 20+）*：

```bash
git clone --depth 1 --branch v0.2.2 https://github.com/Etan330/ZeroBloat.git
node ZeroBloat/skills/zerobloat/scripts/scan.mjs --no-project
```

### 方式二：固定版本、可审阅安装（`install.sh`）

先克隆固定版本标签 `v0.2.2`，审阅本地 `install.sh` 并用 `--dry-run` 预览，确认后再执行 *（兼容 macOS 自带 Bash 3.2 与 Linux，不使用 `curl | bash`）*：

```bash
git clone --depth 1 --branch v0.2.2 https://github.com/Etan330/ZeroBloat.git ~/.zerobloat/repo
cd ~/.zerobloat/repo
less install.sh                               # 运行前先审阅脚本
bash install.sh --local . --dry-run           # 预览计划创建的软链接
bash install.sh --local .                     # 创建链接并执行只读体检
```

- 将 `skills/zerobloat` 链接到 `~/.agents/skills` 及检测到的独立目录（Claude Code、Antigravity IDE、Trae、Trae CN、OpenClaw）——已指向共享中心的目录会自动跳过，已有文件和自定义链接完整保留。
- 装完立即跑一次纯只读全机体检 *（可用 `--no-scan` 跳过）*。
- 后续升级时，检阅新版本标签差异并切换过去后重跑 `bash install.sh --local .`。

**可逆卸载** *（只把匹配的软链接移入 `~/.zerobloat/quarantine/`，保留 `~/.zerobloat/repo` 与所有用户文件，并打印 Undo 恢复命令）*：

```bash
bash ~/.zerobloat/repo/install.sh --local ~/.zerobloat/repo --uninstall --dry-run
bash ~/.zerobloat/repo/install.sh --local ~/.zerobloat/repo --uninstall
```

### 方式三：直接丢给你的 AI Agent

把这段话发给 Claude Code、Codex、Antigravity 或 Cursor：

```text
请把 https://github.com/Etan330/ZeroBloat 的固定版本标签 v0.2.2 克隆到 ~/.zerobloat/repo。
先帮我摘要审阅 install.sh，并用 `bash install.sh --local . --dry-run` 展示安装计划，
等我确认后再安装。装好后跑一次只读扫描，告诉我最值得处理的三个问题。
```

<details>
<summary><b>方式四：插件安装、Skills CLI 或 Vault 隔离检查</b></summary>

**插件安装** *（附标准 [`.claude-plugin/plugin.json`](.claude-plugin/plugin.json)）*：

```bash
agy plugin install https://github.com/Etan330/ZeroBloat
```

**可选：`skills.sh` CLI 安装**：

```bash
npx skills add Etan330/ZeroBloat
```

**独立运行扫描器 / 推送前隔离检查 Vault** *（排除本机配置、项目、日志和 `rules/local.private.md`）*：

```bash
scan="$HOME/.zerobloat/repo/skills/zerobloat/scripts/scan.mjs"
node "$scan" --json                                              # 本机 + 当前项目
node "$scan" --no-project --check                                # 仅本机
node "$scan" --vault ~/.zerobloat/vault                          # 常规扫描加入 Vault
node "$scan" --vault-only ~/.zerobloat/vault --check --json      # 推送前隔离体检
```

使用 `--check` 时，退出码：**`0`** 无阻断项 · **`1`** 参数/配置/扫描错误 · **`2`** 超出阈值或发现高风险隐私问题（原因见 JSON 的 `checkReasons`；中风险隐私提示与描述重叠仅供复核）。

</details>

---

## 核心亮点

### Orca 式全机自动发现（40+ 工具）

`scan.mjs` 用三信号（配置目录 + `PATH` 可执行文件 + macOS `.app`）自动识别 **40+ 个 AI 编程工具与编排器**（仅存在项目配置时标为 `project` 信号）。指向同一真实文件的软链接只计一次，不会误报重复。

<details>
<summary><b>查看全部 40+ 工具识别清单</b></summary>

- **主力工具（12）** · Claude Code、Codex、Antigravity IDE、Antigravity CLI、Gemini CLI、Cursor、Windsurf、Trae、Trae CN、OpenCode、OpenClaw、GitHub Copilot
- **扩展生态（28）** · Cline、Roo Code、Kilo Code、Amp、Goose、Zed、Continue、Augment、Kiro CLI、Qoder、Qoder CN、Qwen Code、Kimi Code CLI、MiniMax Code、CodeBuddy、Lingma、Droid、Warp、AiderDesk、Junie、Devin、Pi、Mistral Vibe、OpenHands、Grok Build、Hermes Agent、ZCode、Autohand Code
- **编排器** · Orca

</details>

### 不打折扣瘦身

在精简、合并或折叠多子技能包（例如把 14 个顶层子 Skill 收敛成 1 个薄路由 + `references/`）之前，必须列出逐条**不打折扣核对单**，证明每条承重规则、触发条件与边界处理都有明确去处。重复检测对比的是规范化后的 `SKILL.md` 正文，合并前仍会对照脚本与参考资料。

### 隔离式私有 GitHub 同魂同步

```text
~/.zerobloat/vault/
├── vault.json              # 本地 blockedTerms[]（校验配置格式，非法 JSON 直接报错）
├── rules/
│   ├── global.md           # 跨 Agent、跨电脑同步的精炼规则
│   └── local.private.md    # 已 gitignore，跳过推送扫描，仅留在本机
├── skills/<name>/          # 唯一真相源，投影到各 Agent
└── .gitignore
```

`--vault-only <目录> --check` 扫描工作目录文本（含根文件、隐藏文件、嵌套规则、脚本以及软链接目标字符串而不跟随链接），跳过含 NUL 字节的二进制文件和 `rules/local.private.md`，并在技能名、描述、路径、重叠样本和诊断信息中统一遮盖敏感匹配。模式匹配可能漏检，提交推送前请另行复核暂存差异与待推送提交。

---

## 安全边界

| 原则 | 保障方式 |
|---|---|
| **默认只读** | `scan.mjs` 不含任何写入/删除 `fs` 调用（CI 自动守卫）；定时巡检只报告（`0` / `1` / `2`）。 |
| **不打折扣** | 精简、合并、折叠前强制核对每条承重规则的存活位置。 |
| **全程可逆** | 改动前备份到 `~/.zerobloat/backups/`；停用项与卸载链接移入 `~/.zerobloat/quarantine/` 并打印 Undo 命令。 |
| **保护系统目录** | 技能、规则与日志扫描统一跳过 `.system`、`builtin/skills`、`.orca-skill-digests`、`.git` 与 `node_modules`。 |
| **严格隔离与脱敏** | `--home` 忽略继承的 Agent 环境变量与系统探测；`--vault-only` 隔离预检；非法 `vault.json` 退出码 `1`。 |
| **日志线索仅供参考** | 最多扫描 400 个近期 Claude Code / Codex 日志（单文件 ≤2 MiB，默认 30 天）；零命中绝不能作为删除依据。 |

---

## 仓库结构

ZeroBloat 自己先做到零臃肿——0 运行时依赖、45 行主入口、自带隔离回归测试：

```text
ZeroBloat/
├── .github/workflows/test.yml         # CI 矩阵（Ubuntu + macOS，Node 20 + 22）
├── .claude-plugin/plugin.json         # 插件清单（v0.2.2）
├── install.sh                         # 兼容 Bash 3.2 的可逆原生安装器
├── skills/zerobloat/
│   ├── SKILL.md                       # 纯触发入口路由（45 行，零人设）
│   ├── scripts/scan.mjs               # 零依赖、纯只读 40+ Agent 扫描器
│   └── references/
│       ├── discover.md                # 全机 Agent 盘点与体检单
│       ├── slim.md                    # 无损瘦身与隔离回滚流程
│       ├── absorb.md                  # 增量吸收 Delta 闸门
│       ├── sync.md                    # 私有 GitHub Vault 与防循环投影
│       └── triggers.md                # 三层触发与只读定时巡检
└── tests/                             # 临时目录与本地 Git 隔离回归测试
```

本地运行全部测试（需要 Node.js 20+、Bash、Git，无需装包）：

```bash
node --test tests/*.test.mjs
```

## 致谢与许可

路径识别、诊断与工作流设计参考了以下开源项目：

- [vercel-labs/skills](https://github.com/vercel-labs/skills)（MIT）
- [dyoshikawa/rulesync](https://github.com/dyoshikawa/rulesync)（MIT）
- [Trkzi-Omar/prune-skills](https://github.com/Trkzi-Omar/prune-skills)（MIT）
- [aka-luan/doc-cleanup](https://github.com/aka-luan/doc-cleanup)（MIT）
- [xigua-wang/skill-doctor](https://github.com/xigua-wang/skill-doctor)（MIT）
- [Orca](https://github.com/stablyai/orca)（自动发现本机已安装 Agent 的体验）

基于 [MIT](LICENSE) 许可开源。
