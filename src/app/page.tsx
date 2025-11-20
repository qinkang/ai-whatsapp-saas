import { SectionCard } from "@/components/SectionCard";

const bullet = (items: string[]) => (
  <ul className="list-disc space-y-1 pl-5 text-slate-700">
    {items.map((text) => (
      <li key={text}>{text}</li>
    ))}
  </ul>
);

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-10">
      <header className="space-y-2 text-center">
        <p className="text-sm font-medium text-brand-600">CaseStudy · 多租户 WATI / Supabase / RAG 方案</p>
        <h1 className="text-3xl font-bold text-slate-900">AI WhatsApp 自动化 SaaS 架构蓝图</h1>
        <p className="text-sm text-slate-600">覆盖多租户隔离、RAG、WATI Webhook、实时监控、Loopback 学习与 DevOps</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <SectionCard title="1) 多租户 Supabase 架构" subtitle="Schema + JWT claims + RLS">
          {bullet([
            "核心表：tenants、branches、users、contacts、conversations、messages、sessions、conversions、documents、document_chunks(pgvector)。",
            "JWT Claims：包含 tenant_id、branch_ids、role（owner/manager/agent），Edge Function 发放自定义 JWT。",
            "RLS 示例：policy messages_tenant_isolation -> using (tenant_id = auth.jwt() ->> 'tenant_id'); manager 可按 branch_id 过滤。",
            "统一监控：使用视图 v_events 汇总各租户匿名化指标，RLS 允许平台管理员 role = 'platform' 读取。"
          ])}
        </SectionCard>

        <SectionCard title="2) WATI Webhook 集成" subtitle="Edge Function / Next API Route">
          {bullet([
            "WATI Webhook -> /api/wati，校验 x-wati-signature = WATI_WEBHOOK_SECRET。",
            "写入 messages 表（direction, sender, recipient, content, metadata）。",
            "出站消息：Supabase Queue/Edge Function 拉取 message_jobs 表，调用 WATI 发送并处理 429/5xx 重试。",
            "失败重试：指数退避 + DLQ，n8n 可监听 DLQ 触发人工介入。"
          ])}
        </SectionCard>

        <SectionCard title="3) 事件总线 + Loopback" subtitle="全量会话与转化入仓">
          {bullet([
            "消息、AI 回复、booking 转化事件写入 supabase rpc log_event(event_type, payload, conversation_id)。",
            "conversation_id + session_token 用于关联家长会话与后续转化记录（conversions 表）。",
            "loopback 同步：定时作业将 AI 回复、命中向量、转化率写入 model_feedback 表，供 Fine-tune。"
          ])}
        </SectionCard>

        <SectionCard title="4) Next.js 14 仪表盘" subtitle="实时消息/AI 置信度/漏斗">
          {bullet([
            "App Router + Server Components，使用 Supabase Realtime 订阅 messages, conversions。",
            "界面：对话列表、向量命中得分、AI 回复置信度、漏斗（询问→预约→付费）。",
            "RLS 通过 supabase-js 会话 token 保证仅看到所在 tenant/branch 数据。",
            "Tailwind + streaming SSR，减少闪烁；Zustand 缓存实时消息。"
          ])}
        </SectionCard>

        <SectionCard title="5) 实时监控" subtitle="SSE / Realtime 扩展性">
          {bullet([
            "每个会话的 channel = tenant_id:branch_id:conversation_id，客户端订阅对应频道。",
            "Supabase Realtime 水平扩展 + Presence 显示坐席/AI 占线状态。",
            "对高并发会话，前端仅保留最近 200 条消息，使用虚拟列表。"
          ])}
        </SectionCard>

        <SectionCard title="6) RAG 管道" subtitle="pgvector + 动态重排">
          {bullet([
            "documents/document_chunks 存储 FAQ/SOP/活动，使用 pgvector 创建 ivfflat 索引。",
            "管道：检索(K=8)->重排(MMR)->构造提示-> 调用 LLM-> 生成 -> 写 messages(direction='outbound', is_ai=true)。",
            "embedding version 列记录模型版本，转化率差时可分桶对比。",
            "向量检索日志写入 rag_logs(hit_ratio, latency, used_docs)。"
          ])}
        </SectionCard>

        <SectionCard title="7) Loopback 学习" subtitle="转化驱动的模型优化">
          {bullet([
            "转化定义：trial_booked、payment_captured，记录 conversion_value、source_message_id。",
            "model_feedback 关联 rag_logs 与 conversions，标记 success=true/false；每晚导出做 FT/RLAIF。",
            "AI 回复内嵌 suggestion_id，用于 A/B 归因；Supabase Task 定时聚合 CTR/转化。"
          ])}
        </SectionCard>

        <SectionCard title="8) 转化归因逻辑" subtitle="Session Tagging">
          {bullet([
            "会话开始分配 session_token（短期 cookie），消息记录 session_token、source_campaign。",
            "当 booking/payments 入仓时反查最近 N 分钟同 session_token 的 AI 回复，标记 attribution_source。",
            "指标：AI success rate = 转化会话数 / AI 参与会话数；按 branch/活动分组。"
          ])}
        </SectionCard>

        <SectionCard title="9) IaC & 部署" subtitle="Terraform / GitHub Actions">
          {bullet([
            "Terraform 部署 Supabase project/Storage/RLS/Functions，n8n Helm chart on Kubernetes，Vercel 部署 Next Edge。",
            "GitHub Actions：lint -> test -> db:schema:diff -> deploy Edge Function -> trigger n8n workflow sync。",
            "环境分层：dev/stage/prod，各自 Supabase project + WATI sandbox/production。"
          ])}
        </SectionCard>

        <SectionCard title="10) 观测与度量" subtitle="Grafana/Metabase">
          {bullet([
            "Supabase Logflare -> BigQuery/ClickHouse，Grafana 监控 WATI Webhook 延迟、RAG hit ratio、delivery 率。",
            "Edge Function 中间件埋点 log_event('latency', ...)，n8n Webhook 记录 retries。",
            "Metabase 查询漏斗与 AI 成功率，支持租户维度过滤。"
          ])}
        </SectionCard>

        <SectionCard title="11) 故障模拟" subtitle="重复自动回复定位步骤">
          {bullet([
            "检查 WATI Webhook 是否重复发送：比对 external_message_id 去重，查看 WATI 重试头。",
            "Supabase queue 是否未消费 ack：检查 message_jobs 状态与重试次数。",
            "n8n 回环：查看 workflow log 是否再次触发出站 API，必要时加入去重锁（conversation_id + external_id）。"
          ])}
        </SectionCard>

        <SectionCard title="12) 转化下降排查" subtitle="准确率升高但转化-15%">
          {bullet([
            "假设：语气/促销弱化、回复过长导致放弃、过滤器拦截付款链接、RAG 召回偏题。",
            "排查：对比 A/B 提示语的转化率；查看 AI 回复长度/发送时间分布；检查支付落地页性能。",
            "回滚最近模型/提示变更，使用 model_feedback 聚合维度（branch/campaign/time）。"
          ])}
        </SectionCard>
      </div>
    </main>
  );
}
