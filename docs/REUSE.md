# 复用清单（REUSE）

> 原则见宪章第 9 条：先搜、再复用、最后才自己写。星数和许可证查询于 2026-12-20（GitHub API）。
> 状态：`采用` 已决定使用｜`候选` 待在对应 spec 的 plan 中评估｜`参考` 只借思路，不拷贝代码或文字。

## 工具与流程

| 项目 | ★ | 许可证 | 用途 | 状态 |
|---|---|---|---|---|
| [github/spec-kit](https://github.com/github/spec-kit) | 15.6 万 | MIT | SDD 流程与目录结构（constitution / spec / plan / tasks） | 采用（结构），不强制装工具 |
| [vercel-labs/skills](https://github.com/vercel-labs/skills) | 4.4 万 | MIT | `npx skills add` 把母库装到 40+ 个 agent。MVP 不自造安装器 | 采用 |
| [xigua-wang/skill-doctor](https://github.com/xigua-wang/skill-doctor) | 267 | MIT | 各 agent 的 skill 路径发现、优先级、冲突检测，可复用到 `scan` | 候选（001 plan 评估） |
| [dyoshikawa/rulesync](https://github.com/dyoshikawa/rulesync) | 1744 | MIT | 各工具规则文件格式与路径知识，供 `scan` 适配和 v0.4 `sync` 使用 | 候选 |
| [promptfoo/promptfoo](https://github.com/promptfoo/promptfoo) | 2.9 万 | MIT | v0.3 `absorb` 的 A/B 对比评测引擎 | 候选（v0.3） |
| [modiqo/skillspec](https://github.com/modiqo/skillspec) | 640 | Apache-2.0 | skill 体检与风险报告思路 | 参考 |
| [YTruman/better-skill](https://github.com/YTruman/better-skill) | 378 | MIT | skill 打分标准 | 参考 |

## 母库内容来源

| 项目 | ★ | 许可证 | 用途 | 注意 |
|---|---|---|---|---|
| [obra/superpowers](https://github.com/obra/superpowers) | 34 万 | MIT | 工程纪律类 skill（TDD、调试） | 可改写融合，保留署名 |
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | 13 万 | MIT | 前端去 AI 塑料味 | 可改写融合，保留署名 |
| [blader/humanizer](https://github.com/blader/humanizer) | 8.3 万 | MIT | 写作去 AI 味 | 可改写融合，保留署名 |
| [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | 24 万 | **无许可证** | 编码行为规则 | **只能参考思路，不能拷贝原文** |
| [anthropics/skills](https://github.com/anthropics/skills) | 21 万 | 仓库级无，单个 skill 各有许可 | Agent Skills 官方格式与范例 | 按单个 skill 的许可处理 |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | 3.6 万 | **无许可证** | 前端与设计类 skill | 只能参考思路 |

## 规则

1. 拷贝或改写代码、文字前，先确认许可证；**无许可证 = 不能拷贝**。
2. 母库每个 skill 在文件末尾或 `library/CREDITS.md` 注明灵感来源。
3. 新增依赖前检查：近 6 个月有维护、体积小、无重量级传递依赖。
4. 新复用项写进本表，并在对应 plan 里写明理由。
