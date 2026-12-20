# 开发流程：SDD + TDD

## 1. 总流程

```mermaid
flowchart LR
    A["想法"] --> B["spec.md<br/>做什么、为什么、验收标准"]
    B --> C{"负责人批准?"}
    C -- 否 --> B
    C -- 是 --> D["plan.md<br/>怎么做、复用什么"]
    D --> E["tasks.md<br/>拆成可测试的小任务"]
    E --> F["TDD 实现<br/>Red → Green → Refactor"]
    F --> G["验收<br/>对照 spec 逐条检查"]
    G --> H["合并 + 更新文档"]
```

目录约定沿用 GitHub [spec-kit](https://github.com/github/spec-kit) 的结构，但不强制安装它的工具：

```
specs/
  001-scan/
    spec.md    # 做什么、为什么（不写技术细节）
    plan.md    # 技术方案、复用调研结果、数据结构
    tasks.md   # 有序任务清单，每个任务对应一组测试
```

模板在 [specs/_templates/](../specs/_templates/)。

## 2. SDD 规则

1. **spec 只写"做什么、为什么"**：用户故事 + 验收标准（Given / When / Then）+ 明确的"不做"。
2. **spec 状态**：`Draft` → `Approved`（负责人批准）→ `Implemented`。只有 `Approved` 才能进入 plan。
3. **plan 必须包含复用调研**：列出搜过的 GitHub 项目、许可证、为什么用或不用。
4. **tasks 粒度**：每个任务半天内能完成，并能写出至少一个先失败的测试。
5. **改需求先改 spec**，再改代码。代码和 spec 不一致时，以 spec 为准，或者先更新 spec。

## 3. TDD 规则

1. **Red**：先写一个描述期望行为的测试，运行，确认它因为"功能不存在"而失败。
2. **Green**：写刚好让测试通过的最少代码。
3. **Refactor**：测试保持绿色的前提下整理代码。
4. 修 bug 也一样：先写能复现 bug 的测试。
5. 测试用临时目录和 `tests/fixtures/` 模拟 home 目录，不碰真实环境。
6. 核心逻辑（发现、解析、计数、规则匹配）必须有单元测试；每个 CLI 命令至少一个端到端冒烟测试。

## 4. 技术栈（初定，在 001 的 plan 中最终确认）

| 项 | 选择 | 理由 |
|---|---|---|
| 语言 | TypeScript（strict） | `npx` 分发；与 vercel-labs/skills、rulesync 同生态，方便复用 |
| 运行时 | Node ≥ 20 | |
| 包管理 | pnpm | |
| 测试 | Vitest | 快，TS 原生支持 |
| 构建 | tsup | 零配置打包 CLI |
| 候选依赖 | commander（CLI）、gray-matter（frontmatter）、tinyglobby（文件匹配）、gpt-tokenizer（token 估算）、picocolors（终端颜色） | 均为成熟的小依赖，用前在 plan 里确认 |

## 5. Git 规则

- 分支：`main` 永远可发布；功能分支 `feat/<spec编号>-<名字>`，如 `feat/001-scan`。
- 提交信息用 Conventional Commits：`feat:` `fix:` `test:` `docs:` `refactor:` `chore:`。
- 每次提交测试都是绿的；小步提交。
- 不推送远程，除非负责人要求。

## 6. 完成的定义（Definition of Done）

- [ ] spec 中所有验收标准都有对应测试，并且通过
- [ ] `pnpm test`、`pnpm lint`、`pnpm typecheck` 全绿
- [ ] 新复用的项目已记入 REUSE.md
- [ ] 对照宪章自查（尤其是只读、零臃肿、证据优先）
- [ ] 用户可见的变化已更新到 README
- [ ] spec 状态改为 `Implemented`

## 7. 给 AI agent 的工作方式

- 开工前读：`docs/PROJECT.md` → `docs/CONSTITUTION.md` → 本文件 → 当前 spec。
- 一次只做一个 spec；不擅自扩大范围，发现新需求记到 spec 的"待定"里。
- 不确定方向或审美时，停下来问负责人。
- 委派 Codex CLI 前：先运行 `codex login status` 并确认额度；只交执行类任务；产出必须审核。
