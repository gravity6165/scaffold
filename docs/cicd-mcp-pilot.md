# Option A GitHub MCP Pilot

这是一个只读安全的 Option A 探索分支试点文件，用于验证通过 GitHub MCP 完成以下流程：

1. 从 `main` 创建探索分支 `exp/cicd-mcp-pilot`
2. 提交单个无害纯文本文件（不修改任何应用代码或 `.github/workflows/`）
3. 创建指向 `main` 的 Draft PR，验证 `PR CI Gate` 自动触发情况

本次试点不会合并到 `main`，不会修改生产代码，也不会触发 Cloudflare 生产部署。
