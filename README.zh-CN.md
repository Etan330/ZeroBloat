<div align="center">

# ZeroBloat（零臃肿）

**找出 40 多种 AI 编程工具里的重复技能、同名冲突和隐私风险。**

[![版本](https://img.shields.io/badge/version-0.2.0-2563eb.svg?style=flat-square)](.claude-plugin/plugin.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg?style=flat-square)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-16a34a.svg?style=flat-square)](skills/zerobloat/scripts/scan.mjs)
[![只读扫描器](https://img.shields.io/badge/扫描器-纯只读-0f172a.svg?style=flat-square)](#扫描范围)

[English](README.md) · **简体中文**

</div>

ZeroBloat 包含一个[只读扫描器](skills/zerobloat/scripts/scan.mjs)和一个 [Agent Skill](skills/zerobloat/SKILL.md)。扫描器在本机运行，无需安装 npm 包、配置 API Key 或调用模型。拿到报告后，可以让 Agent 比较冲突的规则，列出哪些能合并、哪些必须保留，等你确认后再改。

**v0.2.0 更新**　新增 `--vault-only`，可以单独检查待同步的目录。Vault 配置有误时会停止检查。报告会遮盖技能描述和诊断信息中匹配的敏感内容。卸载时保留源码，只隔离目标匹配的软链接。

## 先跑一次只读扫描

需要 Git 和 Node.js 20 或更高版本。在你想存放项目的位置运行以下命令。它会把仓库克隆到本地，不会安装 Skill 或创建软链接。

```bash
git clone --depth 1 https://github.com/Etan330/ZeroBloat.git
node ZeroBloat/skills/zerobloat/scripts/scan.mjs --no-project
```

<details>
<summary><b>查看报告示例 · 为什么三行记录只算两份技能？</b></summary>

这段输出取自一次临时目录测试。Codex 读取共享目录，Claude Code 单独存了一份同名技能。

```text
Tokens     [░░░░░░░░░░░░░░░░░░░░] 36 / 4,000 est. (1%)
Inventory  2 unique skills · 1 rule · 0 protected skipped

Detected Agents (3)
  Agent                   Signals  Mode       Active  Legacy  Rules
  Shared Hub (~/.agents)  config   universal       1       0      0
  Claude Code             config   siloed          1       0      0
  Codex                   config   universal       1       0      1

Diagnostics
    1  Exact duplicates
         · review (2 copies)
    1  Name collisions
         · review (2 paths)

Status: BLOATED  exactDuplicates=1 · nameCollisions=1
```

共享目录和 Codex 指向同一个文件。Claude Code 中的另一份 `review` 名称相同，`SKILL.md` 统一换行并去掉首尾空白后，内容也相同。两条告警说的是同一对文件。合并前还要对照目录中的脚本、参考资料和其他资源。

</details>

## 安装与升级

安装器适用于 macOS 和 Linux，需要 Bash 和 Git。可以先查看 [install.sh](install.sh)，再运行下面的命令预览操作。

```bash
curl -fsSL https://raw.githubusercontent.com/Etan330/ZeroBloat/main/install.sh | bash -s -- --dry-run
```

确认计划后，执行安装或升级。

```bash
curl -fsSL https://raw.githubusercontent.com/Etan330/ZeroBloat/main/install.sh | bash
```

- 首次安装会把 `main` 克隆到 `~/.zerobloat/repo`。从 v0.1.0 升级也用上面的命令。更新前会检查远端地址、当前分支和本地改动，只允许在干净的 `main` 上快进。
- 安装器会向 `~/.agents/skills` 和检测到的 Claude Code、Antigravity IDE、Trae、Trae CN、OpenClaw 独立目录添加软链接。已有文件和自定义链接会保留。扫描器能识别的工具多于安装器直接写入的目录。
- 装有 Node.js 20 或更高版本时，安装后会自动执行全机只读扫描。可用 `--no-scan` 跳过。已有可信的本地仓库时，在仓库根目录运行 `bash install.sh --local .` 即可直接链接。

**卸载请使用升级后的 v0.2.0 安装器。** 先预览，再把匹配的链接移到 `~/.zerobloat/quarantine/`。源码目录会保留。通过 `--local` 安装的用户，请在原仓库运行 `bash install.sh --local . --uninstall`，预览时加上 `--dry-run`。安装器会打印链接和版本更新的回滚命令。

```bash
bash ~/.zerobloat/repo/install.sh --uninstall --dry-run
bash ~/.zerobloat/repo/install.sh --uninstall
```

也可以直接把这段话发给 Agent。

> 请从 https://github.com/Etan330/ZeroBloat 获取 install.sh，用 --dry-run 给我看安装计划。等我确认后再安装，然后只读扫描，告诉我最值得处理的三个问题。

<details>
<summary>使用插件安装</summary>

支持 `agy plugin install` 的环境可以通过[插件清单](.claude-plugin/plugin.json)安装。

```bash
agy plugin install https://github.com/Etan330/ZeroBloat
```

</details>

## 扫描范围

```bash
scan="$HOME/.zerobloat/repo/skills/zerobloat/scripts/scan.mjs"
node "$scan" --json                            # 本机和当前项目
node "$scan" --no-project --check              # 仅本机
node "$scan" --vault ~/.zerobloat/vault        # 在常规扫描中加入 Vault
node "$scan" --vault-only ~/.zerobloat/vault --check --json
```

| 项目 | 实际行为 |
|---|---|
| Agent 识别 | 检查配置路径、`PATH` 中的可执行文件和 macOS 应用包。只有 `project` 信号时，仅说明项目里有相关文件。[查看识别列表](skills/zerobloat/scripts/scan.mjs) |
| 数量与开销 | 指向同一真实文件的链接只计一次。Token 估算覆盖清单中的规则、技能名称和描述，各客户端实际加载量可能不同。 |
| 使用记录 | 最多读取 400 个本机 Claude Code 和 Codex 日志文件，每个不超过 2 MiB，默认回看 30 天。没有命中记录不能作为删除依据。 |
| 指定用户目录 | `--home <目录> --no-project` 会忽略环境变量指定的 Agent 路径。加上 `--probe-system` 才会探测系统命令和应用。软链接仍可能指向该目录之外的技能。 |
| 保护目录 | 跳过 `.system`、`builtin/skills`、`.orca-skill-digests`、`.git` 和 `node_modules`。 |

<details>
<summary>查看支持识别的工具</summary>

- **常用工具**　Claude Code、Codex、Antigravity IDE、Antigravity CLI、Gemini CLI、Cursor、Windsurf、Trae、Trae CN、OpenCode、OpenClaw、GitHub Copilot
- **其他工具**　Cline、Roo Code、Kilo Code、Amp、Goose、Zed、Continue、Augment、Kiro CLI、Qoder、Qoder CN、Qwen Code、Kimi Code CLI、MiniMax Code、CodeBuddy、Lingma、Droid、Warp、AiderDesk、Junie、Devin、Pi、Mistral Vibe、OpenHands、Grok Build、Hermes Agent、ZCode、Autohand Code
- **编排工具**　Orca

</details>

使用 `--check` 时，退出码 **0** 表示没有阻断项，**1** 表示参数或扫描出错，**2** 表示超过阈值或发现高风险隐私问题。具体原因见 JSON 的 `checkReasons`。中风险隐私提示和描述重叠仅供复核。

### 同步私有 Vault 前

运行 `--vault-only <目录> --check`，排除本机配置、当前项目和会话日志的干扰。扫描范围包括工作目录中的根文件、隐藏文件、嵌套规则和脚本。遇到软链接时只检查链接目标字符串。含 NUL 字节的文件和 `rules/local.private.md` 会跳过。

可以在本地 `vault.json` 设置敏感词，例如 `{"blockedTerms":["internal.example"]}`。请把私密词表和 `rules/local.private.md` 排除在 Git 之外，另行检查暂存差异和即将推送的提交。报告含本地路径，模式匹配也可能漏检。详见[同步手册](skills/zerobloat/references/sync.md)。

## 让 Agent 处理报告

| 可以这样说 | 对应手册 |
|---|---|
| “哪些 Agent 在共用同一份技能？列出最值得处理的三个问题。” | [发现](skills/zerobloat/references/discover.md) |
| “对比这些副本，逐条说明合并后每条独有规则保留在哪里。” | [瘦身](skills/zerobloat/references/slim.md) |
| “这篇文章给已有技能带来了哪些新信息？” | [吸收](skills/zerobloat/references/absorb.md) |
| “预览一下两台电脑通过私有 GitHub 仓库同步规则的方案。” | [同魂同步](skills/zerobloat/references/sync.md) |
| “每周只读检查一次，发现问题时提醒我。” | [定期巡检](skills/zerobloat/references/triggers.md) |

手册要求 Agent 在修改前展示方案、取得确认、保存快照并说明回滚方式。定期巡检只报告问题。扫描器本身没有编辑、删除、提交或推送功能。

## 开发与验证

[Skill 入口](skills/zerobloat/SKILL.md)按需加载[详细手册](skills/zerobloat/references/)，[插件清单](.claude-plugin/plugin.json)记录版本。在仓库根目录用 Node.js 20+、Bash 和 Git 运行[回归测试](tests/)。用例使用临时用户目录和本地 Git 仓库。

```bash
node --test tests/*.test.mjs
```

## 致谢与许可

路径识别、诊断和操作流程参考了以下项目。

- [vercel-labs/skills](https://github.com/vercel-labs/skills)（MIT）
- [dyoshikawa/rulesync](https://github.com/dyoshikawa/rulesync)（MIT）
- [Trkzi-Omar/prune-skills](https://github.com/Trkzi-Omar/prune-skills)（MIT）
- [aka-luan/doc-cleanup](https://github.com/aka-luan/doc-cleanup)（MIT）
- [xigua-wang/skill-doctor](https://github.com/xigua-wang/skill-doctor)（MIT）
- [Orca](https://github.com/stablyai/orca)（自动发现本机已安装 Agent 的体验）

基于 [MIT](LICENSE) 许可开源。
