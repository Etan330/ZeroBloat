# ZeroBloat（零臃肿）

> 把散落在各个 AI Agent 里混乱的规则和 Skill，梳理成一个简洁、且不打折扣的闭环环境。

[English](README.md) | 简体中文

ZeroBloat 是一个**深度 Agent Skill**（`skills/zerobloat/`），内置**唯一一个零依赖、纯只读的全机扫描脚本**（`scripts/scan.mjs`）。直接装进你正在用的 Agent 即可运行，不需要额外运行时、不需要另配 LLM API Key，也不会在后台偷偷改你的文件。

## 五步闭环

| 环节 | 解决什么 |
|---|---|
| **发现（Discover）** | 参考 Orca 的三信号检测（配置目录 + `PATH` 可执行文件 + macOS `.app`），自动发现本机 **40+ 个 AI Agent 与编排器**，区分通用目录（`~/.agents/skills`）与独立目录，自动跳过受保护系统目录。 |
| **瘦身（Slim）** | 检出完全重复、同名冲突、旧目录遗留、包目录拥挤、中英文描述重叠、超长文件、frontmatter 异常、坏软链接、死路径及脱敏隐私告警。合并/精简前强制走**不打折扣核对单**，先备份、用隔离区代替硬删、随时可恢复。 |
| **吸收（Absorb）** | 看到新文章、链接或同类 Skill 时，先做逐条 Delta 对比：只选择拒绝、增量补丁、替代或确实空白才新建，不让环境再次发胖。 |
| **同魂（Sync）** | 以 `~/.zerobloat/vault/` 为单一真相源，托管到你自己的**私有 GitHub 仓库**；推送前强制过脱敏门禁，按本机检测到的 Agent 安全投影（防符号链接死循环、覆盖前自动备份、可一键回滚）。 |
| **触发（Triggers）** | 三层触发：自然意图按需触发、关键节点事件触发（装新 Skill/换新模型/换电脑）、以及**严格只读**的定期巡检（`scan.mjs --check`，提供 Antigravity `/automation`、macOS `launchd`、`cron` 模板）。 |

## 安装

仓库发布到 GitHub 后，可使用 [skills CLI](https://github.com/vercel-labs/skills) 安装：

```bash
npx skills add <owner>/Zerobloat
```

或者直接把 `skills/zerobloat/` 复制到你的 Agent 技能目录（如 `~/.agents/skills/zerobloat` 或 `~/.claude/skills/zerobloat`）。

## 单独运行只读扫描器

```bash
node skills/zerobloat/scripts/scan.mjs            # 人类可读报告
node skills/zerobloat/scripts/scan.mjs --json     # 给 Agent 读取的 JSON
node skills/zerobloat/scripts/scan.mjs --check    # 健康返回 0，臃肿返回 2
node skills/zerobloat/scripts/scan.mjs --help     # 查看全部参数
```

需要 Node.js ≥ 20，零依赖，纯只读。

## 安全边界

- **默认只读**：发现与定时巡检永不修改文件。
- **不打折扣**：删减或合并前逐条核对承重规则、触发条件与边界处理。
- **可逆操作**：修改前备份到 `~/.zerobloat/backups/`；停用项移入 `~/.zerobloat/quarantine/` 并保留恢复清单，不直接硬删。
- **保护系统目录**：自动跳过 `.system`、`builtin/skills`、`.orca-skill-digests`、`.git` 与 `node_modules`。
- **脱敏门禁**：推送私有 GitHub 前检测常见明文密钥、本机绝对路径与内网 IP（仅作模式提醒，不替代专业安全审计）。

## 目录结构

```text
skills/zerobloat/
  SKILL.md                 # 精简触发入口（≤80 行）
  scripts/scan.mjs         # 零依赖纯只读全机扫描器
  references/
    discover.md            # Orca 式全机 Agent 盘点
    slim.md                # 无损瘦身与隔离回滚流程
    absorb.md              # 增量吸收判定闸门
    sync.md                # 私有 GitHub Vault 与多 Agent 投影
    triggers.md            # 三层触发与只读定时巡检
```

## 致谢与许可

多 Agent 路径、检测思路与工作流设计参考了以下开源项目：
- [vercel-labs/skills](https://github.com/vercel-labs/skills)（MIT）
- [dyoshikawa/rulesync](https://github.com/dyoshikawa/rulesync)（MIT）
- [Trkzi-Omar/prune-skills](https://github.com/Trkzi-Omar/prune-skills)（MIT）
- [aka-luan/doc-cleanup](https://github.com/aka-luan/doc-cleanup)（MIT）
- [xigua-wang/skill-doctor](https://github.com/xigua-wang/skill-doctor)（MIT）
- [Orca](https://github.com/stablyai/orca)（自动发现本机已安装 Agent 的交互设计）

基于 [MIT](LICENSE) 许可开源。
