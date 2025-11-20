# 运维与流水线说明

## 部署/IaC
- **Terraform**：
  - `supabase_project` 资源定义数据库、存储桶、Edge Functions、RLS 开关。
  - 使用 `supabase_migration` 将 `supabase/schema.sql` 作为迁移脚本。
  - n8n 使用 Helm chart (`kubernetes_manifest`) 部署，暴露 Ingress + Basic Auth。
- **GitHub Actions**：
  1. `npm ci && npm run lint`
  2. `psql`/`supabase db push` 运行 schema diff
  3. 部署 Edge Functions（或 Vercel CLI 发布 Next.js）
  4. 通过 n8n API 触发 workflow 同步（确保 token 使用 repo secret）

## 监控与日志
- **指标**：Webhook 延迟、RAG hit ratio、向量检索耗时、WATI 发送成功率、转化率。
- **采集**：
  - Next API/Edge Functions 记录 `log_event('latency', payload, conversation_id)`；
  - Supabase Logflare 导出到 ClickHouse/BigQuery，Grafana/Metabase 做可视化；
  - n8n workflow log 记录重试与错误，DLQ 事件写入 `messages` metadata。

## 故障排查剧本
1. **重复回复**：
   - 检查 `messages.external_message_id` 是否出现重复；
   - 查看 WATI 请求头 `x-wati-retry`，确认是否为重试导致；
   - 查看 `message_jobs` 队列重试次数，必要时加去重锁（conversation_id + external_id）。
2. **转化下降**：
   - 分析 `model_feedback` 中 success=false 的分布（branch/campaign/time）；
   - 对比最近模型/提示版本的 `rag_logs.model_version`；
   - 检查支付页面/排课接口是否变更导致漏斗破损。

## 实时监控实现
- 前端使用 Supabase Realtime 渠道：`tenant:{tenant_id}:branch:{branch_id}:conversation:{id}`。
- 高并发时采用虚拟列表 + 节流 diff，降低渲染压力。
- Presence 频道展示 AI/人工坐席在线状态，SSE 备用方案在无 WebSocket 环境下回退。
