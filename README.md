# AI WhatsApp SaaS（WATI + Supabase + Next.js 14 + n8n + RAG）

该示例项目回答技术挑战并提供可运行的 Next.js 14 + Tailwind 前端骨架、Supabase 多租户 Schema/RLS、WATI Webhook 示例，以及 Loopback/RAG 设计文档。你可以直接在本地运行或部署到 Vercel，后端使用 Supabase 云端项目 `CaseStudy`。

## 功能概览
- 多租户（泳校分校）隔离：JWT claims + RLS 保护 tenants/branches/messages/conversions。
- WATI Webhook：Next.js API Route 示例，校验签名并写入 Supabase `messages` 表。
- RAG：pgvector 存储 FAQ/SOP/促销，RAG Pipeline 设计（检索→重排→生成→落库）。
- Loopback：转化/会话事件入仓，model_feedback 表为微调提供数据闭环。
- 仪表盘：Next.js 14 App Router + Supabase Realtime 的实时监控视图（本仓库提供 UI 骨架）。
- DevOps：提供 Terraform/GitHub Actions 思路，监控指标方案与故障排查步骤。

## 目录
- `src/app/page.tsx`：中文架构蓝图页面，逐条对应挑战 1-12。
- `src/app/api/wati/route.ts`：WATI Webhook 入站示例（校验签名 + 写消息表）。
- `src/lib/supabase.ts`：服务端/浏览器 Supabase 客户端封装。
- `supabase/schema.sql`：多租户 Schema、RLS、pgvector、事件与反馈表。
- `docs/ops.md`：部署、CI/CD、n8n、监控与故障排查细节。
- `.env.example`：本地开发所需环境变量模板。

## 本地运行步骤（中文）
1. **安装依赖**
   ```bash
   # 如需国内源：npm config set registry https://registry.npmmirror.com
   npm install
   ```
2. **配置环境变量**
   - 复制 `.env.example` 为 `.env.local`，填入 Supabase URL/Key 与 WATI 签名密钥：
   ```bash
   cp .env.example .env.local
   # 编辑 .env.local 设置以下变量
   ```
3. **数据库准备（Supabase 项目 CaseStudy）**
   - 在 Supabase SQL Editor 执行 `supabase/schema.sql`，创建表/索引/RLS/函数。
   - 在项目 Settings -> API 中开启 **Row Level Security**，并创建自定义 JWT claim（tenant_id、branch_ids、role）。
4. **启动开发服务器**
   ```bash
   npm run dev
   # 浏览器访问 http://localhost:3000 查看架构仪表盘页面
   ```
5. **验证 WATI Webhook**
   - 在 WATI Webhook 设置中将 URL 指向 `https://<your-domain>/api/wati`。
   - 设置 header `x-wati-signature = WATI_WEBHOOK_SECRET`。
   - 发送测试消息后应在 Supabase `messages` 表看到新记录。

## 部署建议
- **Vercel**：将环境变量配置到项目 Settings，API Route `/api/wati` 运行在 Edge/Node 环境。
- **Supabase Edge Functions**：可将 WATI Webhook 迁移到 Edge Function，减少跳转延迟；RLS 与日志保持一致。
- **n8n**：使用 Helm chart 部署到 Kubernetes；订阅 Supabase Realtime 或监听 DLQ 进行人工介入/补偿。
- **IaC**：建议用 Terraform/Pulumi 管理 Supabase（数据库/存储/函数）、n8n、监控与 Vercel 环境，并在 GitHub Actions 中串联 lint -> test -> db diff -> deploy。

## 进一步扩展
- 在 `src/app` 下添加消息列表、漏斗与 AI 置信度可视化，复用本页的 SectionCard 组件。
- 在 `src/app/api/wati/route.ts` 增加 WATI 发送接口（调用官方 API）与重试队列集成。
- 在 `supabase/schema.sql` 添加更多指标（如消息情感、AI 信心分）以支持精细化 Loopback。

