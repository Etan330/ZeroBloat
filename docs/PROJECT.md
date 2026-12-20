# ZeroBloat 项目初始化文档

> 状态：v0 初始化（2026-12-20）｜负责人：Etan330（方向、审美、验收）｜执行：AI agents
> 来源：Antigravity 会话 `715ffe45-52bd-4be8-9b8d-26c0e5f7ab41`（接手评估 → Superminds 压力测试 → 收敛为 ZeroBloat）

## 1. 一句话

**ZeroBloat：给 AI 做减法的活技能库。模型越强，你的规则应该越短。**

英文：*Your AI isn't getting dumber. It's drowning in stale rules.*

## 2. 唯一着力点（只打一根针）

> 你的 AI 变慢变笨，是因为装了太多过时的死规则。

- 大家不停往 Claude Code / Codex / Cursor / Gemini 里塞网上抄来的 skill 和规则，每一行都在占上下文、花 token。
- 很多规则是为上一代弱模型写的"拐杖"（全大写的 MUST、反复强调、冗长示例），在新模型上没用，甚至帮倒忙。
- 别人教你怎么装第 100 个 skill，**我们只帮你留下最精的那一套，并让它随模型升级自动变短。**

所有功能必须服务这根针，服务不了就砍。

## 3. 产品形态：一份现货 + 三个动作

| 组成 | 解决什么 | 一句话 |
|---|---|---|
| **现货母库** `library/` | 手机刷到 3 秒就想收藏 | 每个高频场景只留一个 ≤80 行的提纯 skill，复制即用 |
| `scan` / `slim` 瘦身 | 旧规则拖后腿、费 token、互相打架 | 扫描本机所有 agent，算出规则负担，标出重复、超长、过时写法，再帮你瘦身 |
| `absorb` 吸收 | 新干货太多，真假难辨 | 新文章或同类 skill 只提取增量，过了盲测才合入，不新增文件 |
| `sync` 同步 | 多工具、多台电脑割裂 | 一套精简技能装到本机所有 agent，跨电脑用私有 Git 同步（脱敏后人工确认） |

## 4. 目标

- **北极星**：GitHub star 数，冲击历史最高星榜。
- **对标**：`andrej-karpathy-skills`（约 24 万星，65 行规则文件）、`obra/superpowers`（约 34 万星）。高星项目靠的是"点开就有干货"的现货内容，纯工具类（同类 linter/scanner 普遍 <1000 星）上限很低。所以**现货母库是门面，CLI 是留存和传播**。
- **阶段目标**：
  1. MVP 上线：README 3 秒钩子 + 5 个母库 skill + 可跑的 `npx zerobloat scan`。
  2. 每次大模型发布都能借势：更新"过时拐杖清单"，用户回来重跑一次 `scan`。
  3. 社区开始给母库和拐杖清单提 PR。

## 5. 用户

- **核心**：同时用 2 个以上 AI 编程/写作 agent、装过一堆 skill 的开发者和 AI 重度用户。
- **外圈**：只用网页版 ChatGPT / Claude / 豆包的人，直接复制母库内容使用。

## 6. 范围

### 做（按版本）

| 版本 | 内容 | 是否需要 LLM |
|---|---|---|
| **v0.1 MVP** | ① 母库 5 个 skill（≤80 行，Agent Skills 标准格式）② `zerobloat scan`：只读扫描本机各 agent 的规则和 skill，输出"臃肿报告"（token 负担、重复、超长、命中过时拐杖清单）③ 安装直接复用 `npx skills add`（vercel-labs/skills），不自己造安装器 | 否，纯确定性，可完整 TDD |
| v0.2 | `slim`：调用本机已装的 agent CLI 生成瘦身建议 → 展示 diff → 用户确认 → 备份 → 可回滚 | 是 |
| v0.3 | `absorb`：增量提取 + 本机多 agent 匿名盲测，胜出才合入 | 是 |
| v0.4 | `sync`：私有 Git 跨机同步 + 脱敏 + 人工确认 | 否 |
| 持续 | 母库扩到 12 个场景；拐杖清单按模型代际更新；贡献宪章 | — |

### 不做

名人头脑库、人设扮演；跨网远程控制电脑；安全扫描或沙箱（不承诺安全）；包管理器或中心化市场；token 账单；PR 审查。理由见 [DECISIONS.md](./DECISIONS.md)。

## 7. MVP 验收标准（v0.1 Done 的定义）

1. `npx zerobloat scan` 在 macOS / Linux 上能发现 Claude Code、Codex、Gemini CLI / Antigravity、Cursor、`~/.agents` 的规则与 skill，全程只读。
2. 报告给出：每个 agent 常驻加载的 token 估算、重复项、超过 80 行的 skill、命中的过时拐杖规则（每条附来源）。
3. 母库 5 个 skill 通过 `zerobloat lint`（≤80 行、frontmatter 合法、无人设扮演），可用 `npx skills add` 安装。
4. README 英文为主、附中文版，首屏能看到钩子和一张报告截图。
5. 所有测试通过，CI 绿。

## 8. 主要风险

| 风险 | 应对 |
|---|---|
| 扫描类工具已有同类（skill-doctor、agentlint 等，均 <1000 星） | 不以扫描为卖点；差异在"跨 agent 全局视角 + 随模型代际更新的拐杖清单 + 现货母库" |
| "过时拐杖"判断被质疑 | 每条拐杖规则必须附公开来源（官方文档、论文），没有来源不收 |
| token 估算不准（各家分词器不同） | 报告标注"估算"，只用于相对比较 |
| 母库质量决定生死 | 负责人亲自审每一个 skill；宁少勿滥 |
| 引用的星数和研究结论来自搜索摘要 | 写进 README 前逐条核对原始出处 |

## 9. 相关文档

- [CONSTITUTION.md](./CONSTITUTION.md)：不可违反的规则
- [WORKFLOW.md](./WORKFLOW.md)：SDD + TDD 开发流程
- [DECISIONS.md](./DECISIONS.md)：关键决策记录
- [REUSE.md](./REUSE.md)：复用清单
- [../specs/](../specs/)：功能规格
