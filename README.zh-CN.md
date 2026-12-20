<div align="center">

# ZeroBloat（零臃肿）

**你的 AI 并没有变笨，它只是被越来越乱、彼此打架的旧规则拖垮了。**

一个深度 Agent Skill + 唯一一个零依赖、纯只读的全机扫描器。自动发现本机 **40+ 个 AI Agent**，把分散混乱的规则和 Skill 梳理成简洁、且**不打折扣**的闭环环境。

[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg?style=flat-square)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/零依赖-0-16a34a.svg?style=flat-square)](#仓库结构)
[![Agents Detected](https://img.shields.io/badge/支持%20Agent-40%2B-2563eb.svg?style=flat-square)](#orca-式全机自动发现)
[![Read-Only Scanner](https://img.shields.io/badge/扫描器-纯只读-0f172a.svg?style=flat-square)](#安全边界)
[![SKILL.md](https://img.shields.io/badge/SKILL.md-44%20行-7c3aed.svg?style=flat-square)](skills/zerobloat/SKILL.md)

[English](README.md) · **简体中文**

</div>

---

```text
ZeroBloat · Full-Machine Agent Audit
────────────────────────────────────────────────────────
Home       /Users/you
Tokens     [████████████████████] 4,620 / 4,000 est. (116%)
Inventory  38 unique skills · 6 rules · 12 protected skipped
           rules=2,940  skillIndex=1,680  logs=84 files/30d

Detected Agents (8)
  Agent                 Signals          Mode       Active  Legacy  Rules
  Shared Hub (~/.agents)  config         universal      31       0      1
  Claude Code           config+cli+app   siloed         29       0      2
  Codex                 config+cli       universal      31       6      1
  Antigravity           config+app       siloed         18       2      1
  Cursor                config+cli+app   universal      31       3      1
  Windsurf              config+app       universal      31       0      1
  OpenCode              config+cli       universal      31       0      1
  Orca (Orchestrator)   config+app       universal       0       0      0

Diagnostics
    2  Exact duplicates
         · release-notes (2 copies)
         · git-hygiene (2 copies)
    1  Name collisions
         · code-review (2 paths)
   11  Legacy leftovers
         · deploy-helper @ ~/.codex/skills/deploy-helper
    1  Namespace crowding
         · 14 links -> ~/packs/content-suite
    3  Description overlaps
         · rule-trim-a <-> rule-trim-b (0.625)
    2  Oversized files/desc
         · huge-guide (skill: 284 > 150)
    1  Broken symlinks
         · old-tool -> ~/missing/old-tool
    2  Dead local paths
         · ~/.claude/CLAUDE.md:19 -> ~/docs/retired.md
    1  Privacy alerts (high=1)
         · [high] Hardcoded user home path (/Us***u/) @ ~/.claude/CLAUDE.md:4

────────────────────────────────────────────────────────
Status: BLOATED  exactDuplicates=2 · nameCollisions=1 · legacyLeftovers=11 · alwaysOnTokens=4620>4000
Next:   Ask your agent to run ZeroBloat slim (read-only first, backup + lossless gate).
Note:   Read-only scan. Session-log usage hints are advisory only.
```

> *以上为 `scan.mjs` 输出示意——消耗 0 个 LLM token，不改任何文件。*

---

## 为什么需要 ZeroBloat？

每装一个新 Skill、每抄一段 `CLAUDE.md`、每换一个新 Agent，下面三个问题就会悄悄恶化：

1. **看不见的常驻上下文税**：所有全局规则和每个 Skill 的描述，每开一次会话都在加载，还没说话就先吃掉一截上下文。
2. **多工具割裂与旧规则打架**：有的 Agent 读 `~/.agents/skills`，有的只认自己的目录，旧目录里还残留着过期副本，互相覆盖冲突。
3. **只进不出的单向发胖**：每次看到好文章或新 Skill 就直接塞进去，从来没有机制把重复的合并掉、把真正的新增融进去。

ZeroBloat **直接装进你已经在用的 Agent 里完成这件事**——不造新运行时，不另配 API Key，也不在后台偷偷改你的文件。

---

## 五步闭环

```mermaid
flowchart LR
    D["1. 发现<br/>40+ Agent 三信号扫描"] --> S["2. 瘦身<br/>不打折扣 + 隔离回滚"]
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
| **同魂（Sync）** | 在 `~/.zerobloat/vault/` 维护唯一真相源，托管到你的**私有 GitHub 仓库**；每次推送前先过脱敏门禁，按本机 Agent 防循环投影并自动备份。 | [sync.md](skills/zerobloat/references/sync.md) |
| **触发（Triggers）** | 三层触发：自然意图、关键节点事件（装新 Skill / 换新模型 / 换电脑）、以及**严格只读**的定期巡检（支持 Antigravity `/automation`、macOS `launchd`、`cron`）。 | [triggers.md](skills/zerobloat/references/triggers.md) |

---

## 快速安装

### 方式一：一行命令安装 + 立即只读体检（推荐）

```bash
curl -fsSL https://raw.githubusercontent.com/Etan330/ZeroBloat/main/install.sh | bash
```

它会做的事：
- 把 ZeroBloat 拉到 `~/.zerobloat/repo`
- 把 `skills/zerobloat` 软链接到 `~/.agents/skills/zerobloat` 以及本机检测到的独立目录 Agent *(若某个 Agent 目录已经指向 `~/.agents/skills`，会自动跳过，绝不造软链接死循环)*
- 装完立刻跑一次**纯只读**的 `scan.mjs` 体检，第一眼看到本机全部 Agent 与问题清单

支持 `--dry-run` 仅预览、`--no-scan` 跳过首次扫描、`--uninstall` 一键卸载链接和 `~/.zerobloat/repo` *(绝不删你的备份、隔离区和私有 Vault)*。

### 方式二：直接丢给你的 AI Agent（不用敲终端）

把下面这段话直接发给 Claude Code / Codex / Antigravity / Cursor：

```text
请从 https://github.com/Etan330/ZeroBloat 用它的 install.sh 安装 ZeroBloat
（先用 --dry-run 给我看计划，等我确认后再执行）。装好后用只读模式跑一次发现扫描，
告诉我本机装了哪些 Agent 以及当前臃肿体检单。
```

<details>
<summary><b>方式三：插件安装、手动克隆或单独跑扫描器</b></summary>

**插件安装** *（已附 `.claude-plugin/plugin.json`）*：

```bash
agy plugin install https://github.com/Etan330/ZeroBloat
```

**手动克隆并链接**：

```bash
git clone --depth 1 https://github.com/Etan330/ZeroBloat.git ~/.zerobloat/repo
ln -s ~/.zerobloat/repo/skills/zerobloat ~/.agents/skills/zerobloat
```

**单独运行只读扫描器** *（需要 Node.js ≥ 20，零依赖）*：

```bash
node ~/.zerobloat/repo/skills/zerobloat/scripts/scan.mjs           # 彩色体检单
node ~/.zerobloat/repo/skills/zerobloat/scripts/scan.mjs --json    # 给 Agent 读取的 JSON
node ~/.zerobloat/repo/skills/zerobloat/scripts/scan.mjs --check   # 健康返回 0，臃肿返回 2
node ~/.zerobloat/repo/skills/zerobloat/scripts/scan.mjs --vault ~/.zerobloat/vault --no-project --check
```

</details>

---

## 核心亮点

### Orca 式全机自动发现

`scan.mjs` 不靠猜单个目录，而是用三信号（配置目录 + `PATH` 可执行文件 + macOS `.app`）自动识别 **40+ 个 AI Agent 与编排器**：

- **通用中心**：`~/.agents/skills`、`~/.agents/AGENTS.md`、`SOUL.md`、`memory.md`
- **主力 Agent**：Claude Code、Codex、Antigravity、Antigravity CLI、Gemini CLI、Cursor、Windsurf、Trae、Trae CN、OpenCode、OpenClaw、GitHub Copilot
- **扩展生态（28+）与编排器**：Cline、Roo Code、Kilo Code、Amp、Goose、Zed、Continue、Augment、Kiro CLI、Qoder、Qoder CN、Qwen Code、Kimi Code CLI、MiniMax Code、CodeBuddy、Lingma、Droid、Warp、AiderDesk、Junie、Devin、Pi、Mistral Vibe、OpenHands、Grok Build、Hermes Agent、ZCode、Autohand Code，以及 **Orca**

多个软链接指向同一真实路径时自动归并，不会误报重复。

### 不打折扣瘦身

任何精简、合并或折叠多子技能包（例如把 14 个顶层子 Skill 收敛成 1 个薄路由 + `references/`）之前，必须列出逐条**不打折扣核对单**，证明每条承重规则、触发词和边界处理都有明确去处，绝不偷偷丢能力。

### 私有 GitHub 同魂同步

```text
~/.zerobloat/vault/
├── vault.json              # 启用的 Agent、symlink|copy 模式、blockedTerms[]
├── rules/
│   ├── global.md           # 跨 Agent、跨电脑同步的精炼规则
│   └── local.private.md    # 已 gitignore，仅留在本机（绝不推送）
├── skills/<name>/          # 唯一真相源，投影到各 Agent
└── .gitignore
```

每次提交推送前，`scan.mjs --vault ~/.zerobloat/vault --no-project --check` 自动检测并掩码拦截 API Key、私钥头、硬编码本机路径和自定义敏感词 *（仅作常见明文模式检查，不替代专业安全审计）*。

---

## 安全边界

| 原则 | 保障方式 |
|---|---|
| **默认只读** | `scan.mjs` 没有任何写入/删除文件调用；定时巡检只提醒（退出码 `2`）。 |
| **不打折扣** | 精简、合并、替代前强制核对每条承重规则的存活位置。 |
| **全程可逆** | 改动前备份到 `~/.zerobloat/backups/`；停用项移入 `~/.zerobloat/quarantine/` 并保留恢复清单。 |
| **保护系统目录** | 始终跳过 `.system`、`builtin/skills`、`.orca-skill-digests`、`.git`、`node_modules`。 |
| **确认与脱敏** | 任何文件改动或 `git push` 前，必须先过脱敏检查并经本人确认。 |

---

## 仓库结构

ZeroBloat 自己先做到零臃肿——0 运行时依赖、44 行主入口、深度流程按需加载：

```text
ZeroBloat/
├── install.sh                         # 零依赖、防软链接死循环的原生安装器
├── .claude-plugin/plugin.json         # 插件清单（Claude Code / Antigravity）
├── skills/zerobloat/
│   ├── SKILL.md                       # 纯触发入口路由（44 行，零人设）
│   ├── scripts/scan.mjs               # 零依赖、纯只读 40+ Agent 扫描器
│   └── references/
│       ├── discover.md                # 全机 Agent 盘点与体检单
│       ├── slim.md                    # 无损瘦身与隔离回滚流程
│       ├── absorb.md                  # 增量吸收 Delta 闸门
│       ├── sync.md                    # 私有 GitHub Vault 与防循环投影
│       └── triggers.md                # 三层触发与只读定时巡检
├── README.md
├── README.zh-CN.md
└── LICENSE
```

## 致谢与许可

多 Agent 路径、检测思路与工作流设计参考了以下开源项目：

- [vercel-labs/skills](https://github.com/vercel-labs/skills)（MIT）
- [dyoshikawa/rulesync](https://github.com/dyoshikawa/rulesync)（MIT）
- [Trkzi-Omar/prune-skills](https://github.com/Trkzi-Omar/prune-skills)（MIT）
- [aka-luan/doc-cleanup](https://github.com/aka-luan/doc-cleanup)（MIT）
- [xigua-wang/skill-doctor](https://github.com/xigua-wang/skill-doctor)（MIT）
- [Orca](https://github.com/stablyai/orca)（自动发现本机已安装 Agent 的体验）

基于 [MIT](LICENSE) 许可开源。
