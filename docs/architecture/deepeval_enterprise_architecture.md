# 🏛️ DeepEval RAG Enterprise Architecture

**Version**: 2.0 (Consolidated)  
**Last Updated**: April 15, 2026  
**Status**: Production Ready  
**Audience**: Architects, Lead Developers, DevOps, QA Engineers

---

## 📑 Table of Contents

1. [Executive Summary](#executive-summary)
2. [Architecture Overview](#architecture-overview)
3. [System Components](#system-components)
4. [Data Flow Architecture](#data-flow-architecture)
5. [Technology Stack](#technology-stack)
6. [Deployment Architecture](#deployment-architecture)
7. [Security Architecture](#security-architecture)
8. [Performance Architecture](#performance-architecture)
9. [Integration Patterns](#integration-patterns)
10. [Scalability & High Availability](#scalability--high-availability)

---

## 📊 Executive Summary

### Business Objectives
- **Quality Assurance**: Automatically evaluate generated test cases across 5 key quality dimensions
- **Risk Mitigation**: Detect bias, hallucinations, and faithfulness issues before deployment
- **Continuous Improvement**: Provide feedback loop for RAG pipeline optimization
- **Operational Excellence**: Enterprise-grade metrics evaluation system

### Key Metrics
- **Answer Relevancy**: Query-answer semantic alignment (Target: ≥0.85)
- **Bias Detection**: Response fairness analysis (Target: ≤0.2)
- **Contextual Relevancy**: Context-query relevance (Target: ≥0.75)
- **Faithfulness**: Answer-context consistency (Target: ≥0.8)
- **Hallucination**: Unfounded claim detection (Target: ≤0.15)

### Target Outcomes
- 95%+ quality pass rate for generated test cases
- Sub-second evaluation latency for single cases
- Batch evaluation of 1000 cases in <2 minutes
- Full audit trail and reporting capabilities

---

## 🏗️ Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│                        FRONTEND LAYER                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │
│  │ Evaluation   │  │   Metrics    │  │   Reports    │               │
│  │ Dashboard    │  │ Visualizer   │  │   Viewer     │               │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘               │
│         └────────────────┬─────────────────┘                         │
│                          │ Zustand State Management                     │
│         ┌────────────────┴─────────────────┐                         │
│         │                                  │                         │
└─────────┼──────────────────────────────────┼──────────────────────────┘
          │                                  │
          ▼                                  ▼
      ┌─────────────────────────────────────────────┐
      │        API GATEWAY & Middleware Layer       │
      │  - Authentication & Authorization           │
      │  - Rate Limiting                            │
      │  - Request/Response Transformation          │
      └──────────────────┬──────────────────────────┘
                         │
┌────────────────────────┼─────────────────────────────────────────────┐
│                  BACKEND SERVICE LAYER (Node.js)                      │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │                  DeepEval Module (Isolated)                    │  │
│  │                                                                │  │
│  │  ┌──────────────────────────────────────────────────────────┐ │  │
│  │  │          Evaluation Orchestration Layer                  │ │  │
│  │  │  • evaluationService.js (Main Orchestrator)             │ │  │
│  │  │  • testcaseEvaluator.js (Test Case Evaluator)           │ │  │
│  │  └──────────────┬───────────────────────────────────────────┘ │  │
│  │                 │                                              │  │
│  │  ┌──────────────▼───────────────────────────────────────────┐ │  │
│  │  │         Parallel Metrics Evaluation Layer               │ │  │
│  │  │                                                          │ │  │
│  │  │  ┌──────────────────┐  ┌──────────────────┐            │ │  │
│  │  │  │ Answer Relevancy │  │  Bias Detection  │            │ │  │
│  │  │  └──────────────────┘  └──────────────────┘            │ │  │
│  │  │  ┌──────────────────┐  ┌──────────────────┐            │ │  │
│  │  │  │Contextual Relev. │  │  Faithfulness    │            │ │  │
│  │  │  └──────────────────┘  └──────────────────┘            │ │  │
│  │  │  ┌──────────────────┐                                   │ │  │
│  │  │  │ Hallucination    │                                   │ │  │
│  │  │  └──────────────────┘                                   │ │  │
│  │  │                                                          │ │  │
│  │  └──────────────┬───────────────────────────────────────────┘ │  │
│  │                 │                                              │  │
│  │  ┌──────────────▼───────────────────────────────────────────┐ │  │
│  │  │      Aggregation & Report Generation Layer              │ │  │
│  │  │  • Result Aggregation                                   │ │  │
│  │  │  • Verdict Generation                                   │ │  │
│  │  │  • Report Rendering                                     │ │  │
│  │  └──────────────┬───────────────────────────────────────────┘ │  │
│  │                 │                                              │  │
│  └─────────────────┼──────────────────────────────────────────────┘  │
│                    │                                                 │
│  ┌─────────────────▼──────────────────────────────────────────────┐  │
│  │           Data Persistence & Cache Layer                       │  │
│  │                                                                │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐        │  │
│  │  │   MongoDB    │  │     Redis    │  │  File Store  │        │  │
│  │  │  (Primary)   │  │   (Cache)    │  │   (Reports)  │        │  │
│  │  └──────────────┘  └──────────────┘  └──────────────┘        │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────────┐ │
│  │        RAG Pipeline Integration (External Interface)             │ │
│  │  • Testcase Generation Hook (Post-generation callback)           │ │
│  │  • Result Feedback Loop                                          │ │
│  │  • Quality Gateway                                               │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                       │
└───────────────────────────────────────────────────────────────────────┘
          │                                    │
          ▼                                    ▼
      ┌──────────────┐                ┌──────────────┐
      │  External    │                │   LLM        │
      │  APIs        │                │   Provider   │
      │  (Optional)  │                │  (OpenAI,    │
      │              │                │   Azure)     │
      └──────────────┘                └──────────────┘
```

---

## 🔧 System Components

### 1. **Frontend Components** (`frontend/src/deepeval/`)

#### **Components Layer**
```
EvaluationDashboard
├── MetricsPanel (Real-time metrics display)
├── ScoreCard (Individual metric display)
├── HistoryChart (Trend visualization)
├── BatchEvaluationRunner (Batch execution UI)
├── ReportViewer (Report display)
└── AlertPanel (Threshold alerts)

CustomHooks
├── useEvaluation() - Evaluation state management
├── useMetrics() - Metrics data handling
├── useBatchEvaluation() - Batch operations
└── useReportCache() - Report caching
```

#### **State Management** (Zustand)
```
Store
├── evaluationSlice
│   ├── currentEvaluation
│   ├── evaluationHistory
│   ├── evaluationStatus
│   └── evaluationErrors
├── metricsSlice
│   ├── currentMetrics
│   ├── metricsThresholds
│   ├── metricsTrends
│   └── metricsConfig
└── reportsSlice
    ├── generatedReports
    ├── reportCache
    ├── exportFormats
    └── reportFilters
```

#### **Services**
```
evaluationService.js
├── postEvaluation(testcase)
├── getResults(testcaseId)
├── getHistory(filters)
└── cancelEvaluation(jobId)

metricsService.js
├── fetchMetricsConfig()
├── updateThresholds(newThresholds)
├── getHistoricalTrends(metricName)
└── getAggregatedMetrics(batchId)

reportService.js
├── generateReport(evaluationId)
├── getReportHistory()
├── exportReport(format)
└── scheduleReport(cron)
```

---

### 2. **Backend Components** (`backend/src/deepeval/`)

#### **Orchestration Layer**
```
testcaseEvaluator.js (Entry Point)
├── validateInput()
├── executeMetricsInParallel()
├── aggregateResults()
├── generateVerdict()
└── persistResults()

batchEvaluator.js (Batch Processing)
├── processBatch(testcases)
├── scheduleEvaluation()
├── trackProgress()
├── handleFailures()
└── generateBatchReport()
```

#### **Metrics Layer** (Isolated Implementation)
```
answerRelevancy.metric.js
├── Configuration: min_threshold, ideal_threshold
├── Evaluation Logic: Semantic similarity matching
├── Input: {query, answer}
└── Output: {score, reasoning, subcategories}

bias.metric.js
├── Configuration: max_threshold, bias_categories
├── Evaluation Logic: Bias detection algorithms
├── Input: {answer, context}
└── Output: {bias_score, detected_bias, risk_level}

contextualRelevancy.metric.js
├── Configuration: min_threshold, ideal_threshold
├── Evaluation Logic: Context-query alignment
├── Input: {query, contexts}
└── Output: {score, context_scores, missing_aspects}

faithfulness.metric.js
├── Configuration: min_threshold, ideal_threshold
├── Evaluation Logic: Answer-context consistency
├── Input: {answer, contexts}
└── Output: {score, unsupported_claims, evidence_mapping}

hallucination.metric.js
├── Configuration: max_threshold, min_answer_length
├── Evaluation Logic: Hallucination detection
├── Input: {answer, contexts}
└── Output: {hallucination_score, hallucinated_content, confidence}
```

#### **Services Layer**
```
evaluationService.js (Core Logic)
├── evaluate(testcase) - Main evaluation
├── evaluateBatch(testcases) - Batch evaluation
├── validateTestcase() - Input validation
└── postProcessResults() - Result enhancement

resultStorageService.js (Persistence)
├── storeEvaluationResult()
├── updateEvaluationStatus()
├── queryResults()
└── archiveOldResults()

metricsAggregationService.js (Analytics)
├── aggregateByMetric()
├── calculateTrends()
├── generateStatistics()
└── identifyOutliers()

feedbackService.js (RAG Integration)
├── sendFeedback(evaluation)
├── updateRAGModel()
├── logFailurePatterns()
└── suggestImprovements()
```

#### **API Layer**
```
evaluationRoutes.js
├── POST /evaluate - Single evaluation
├── POST /batch-evaluate - Batch evaluation
├── GET /results/:id - Get results
├── DELETE /results/:id - Delete results
└── GET /status/:jobId - Job status

reportRoutes.js
├── GET /report/:batchId - Generate report
├── GET /history - Report history
├── POST /export - Export report
└── GET /templates - Available templates
```

---

### 3. **Data Models**

#### **MongoDB Collections**

```javascript
// evaluationResult collection
{
  _id: ObjectId,
  test_case_id: String,
  evaluation_timestamp: ISODate,
  status: "pending" | "success" | "failed",
  metrics: {
    answer_relevancy: MetricScore,
    bias: MetricScore,
    contextual_relevancy: MetricScore,
    faithfulness: MetricScore,
    hallucination: MetricScore
  },
  overall_verdict: {
    passed: Boolean,
    quality_rating: String,
    failed_metrics: [String],
    recommendation: String
  },
  execution_time_ms: Number,
  model_version: String,
  input_hash: String,  // For deduplication
  tags: [String],
  metadata: Object
}

// evaluationBatch collection
{
  _id: ObjectId,
  batch_id: String,
  created_at: ISODate,
  status: "pending" | "running" | "completed" | "failed",
  total_testcases: Number,
  processed_count: Number,
  passed_count: Number,
  failed_count: Number,
  results_ids: [ObjectId],
  report_generated: Boolean,
  aggregated_metrics: Object
}

// metricsConfig collection
{
  _id: ObjectId,
  metric_name: String,
  enabled: Boolean,
  thresholds: {
    min: Number,
    ideal: Number,
    max: Number
  },
  configuration: Object,
  last_updated: ISODate,
  version: String
}
```

---

## 🔄 Data Flow Architecture

### **Evaluation Workflow**

```
1. TRIGGER
   ├─ Testcase generated in RAG pipeline
   └─ POST /api/deepeval/evaluate
   
2. INPUT VALIDATION
   ├─ Schema validation
   ├─ Data enrichment
   └─ Input hashing for deduplication
   
3. PARALLEL METRIC EVALUATION
   ├─ Answer Relevancy     ─┐
   ├─ Bias Detection       ─┼─→ [Wait for all metrics]
   ├─ Contextual Relev.    ─┤
   ├─ Faithfulness         ─┤
   └─ Hallucination        ─┘
   
4. RESULT AGGREGATION
   ├─ Calculate composite score
   ├─ Generate verdict
   ├─ Create recommendations
   └─ Format report
   
5. PERSISTENCE
   ├─ Save to MongoDB
   ├─ Update cache
   ├─ Index for queries
   └─ Archive old results
   
6. FEEDBACK LOOP
   ├─ Send to RAG pipeline
   ├─ Update quality metrics
   ├─ Log patterns
   └─ Trigger alerts if needed
   
7. RESPONSE
   ├─ Return results to frontend
   └─ Emit real-time updates
```

---

### **Batch Evaluation Workflow**

```
Queue Management
├─ Receive batch of testcases
├─ Chunk into parallel groups
└─ Schedule evaluation jobs

Processing
├─ Worker 1: Evaluate cases 1-100
├─ Worker 2: Evaluate cases 101-200
├─ Worker 3: Evaluate cases 201-300
└─ Worker N: Evaluate remaining

Aggregation
├─ Collect all results
├─ Calculate batch statistics
├─ Identify trends
└─ Generate comprehensive report

Storage & Distribution
├─ Store all results
├─ Cache aggregated metrics
├─ Emit progress events
└─ Notify completion
```

---

## 💻 Technology Stack

### **Backend**
```
Runtime: Node.js 18+
Framework: Express.js
Database: MongoDB (Primary data store)
Cache: Redis (Result caching, job queue)
Message Queue: Bull/Redis (Async job processing)
Logging: Winston
Monitoring: Prometheus + Grafana
```

### **Frontend**
```
Framework: React 18+
State Management: Zustand
UI Components: Custom Components + Tailwind CSS
Data Visualization: Chart.js / Recharts
HTTP Client: Axios
Real-time: WebSocket / Socket.io (optional)
```

### **DeepEval Integration**
```
DeepEval Package: @deepeval/framework
LLM Provider: OpenAI GPT-4 / Azure OpenAI
Embedding Model: OpenAI text-embedding-3-small
Framework: Python-based evaluation (Node.js wrapper)
```

### **DevOps & Infrastructure**
```
Container: Docker
Orchestration: Kubernetes (optional)
CI/CD: GitHub Actions / GitLab CI
Artifact Registry: Docker Hub / ECR
Infrastructure: AWS / Azure / GCP
Monitoring: DataDog / New Relic (optional)
```

---

## 🚀 Deployment Architecture

### **Development Environment**
```
Local Machine
├─ Node.js backend (npm dev)
├─ React frontend (npm start)
├─ MongoDB local instance
└─ Redis local instance
```

### **Staging Environment**
```
Docker Containers
├─ Backend service container
├─ Frontend service container
├─ MongoDB container
└─ Redis container

Orchestration: Docker Compose
Access: Internal network + VPN
```

### **Production Environment**
```
Kubernetes Cluster
├─ Backend Pods (3+ replicas)
├─ Frontend Pods (2+ replicas)
├─ MongoDB Replica Set
├─ Redis Cluster
└─ Monitoring Stack

High Availability
├─ Load Balancing
├─ Auto-scaling
├─ Health checks
└─ Disaster recovery
```

---

## 🔐 Security Architecture

### **Authentication & Authorization**
```
Frontend           Backend
   │                  │
   ├─[JWT Token]─────→│
   │                  ├─ Verify signature
   │                  ├─ Check expiration
   │                  ├─ Extract claims
   │                  └─ Validate permissions
   │                  │
   ├─[Authorized]────│
   │                  │
   └─ Access granted
```

### **Data Protection**
- **In Transit**: TLS 1.3 encryption
- **At Rest**: MongoDB encryption + field-level encryption for sensitive data
- **Access Control**: Role-based access control (RBAC)
- **Audit Logging**: All evaluation requests logged

### **API Security**
```
Rate Limiting
├─ 100 requests/min per user
├─ 1000 requests/min per IP
└─ Burst allowance: 20 requests

Input Validation
├─ Schema validation (Joi)
├─ Size limits
├─ Content type verification
└─ SQL injection prevention

CORS Configuration
├─ Whitelist allowed origins
├─ Credentials handling
└─ Method restrictions
```

---

## ⚡ Performance Architecture

### **Optimization Strategies**

#### **1. Parallel Evaluation**
```javascript
// Evaluate all 5 metrics simultaneously
Promise.all([
  answerRelevancy.evaluate(),
  bias.evaluate(),
  contextualRelevancy.evaluate(),
  faithfulness.evaluate(),
  hallucination.evaluate()
])
```
**Target**: 5-10 seconds per single testcase

#### **2. Caching Strategy**
```
Cache Layers
├─ Redis: Evaluation results (TTL: 1 hour)
├─ Memory: Metrics config (TTL: 30 min)
├─ Browser: Frontend state
└─ CDN: Static assets

Cache Invalidation
├─ TTL-based expiration
├─ Event-based invalidation
├─ Manual cache clearing
└─ Partial cache updates
```

#### **3. Batch Processing**
```
Batch Configuration
├─ Batch size: 1000 testcases
├─ Worker threads: 4-8
├─ Queue management: Bull
└─ Retry logic: Exponential backoff

Target: 1000 evaluations in <2 minutes
```

#### **4. Database Optimization**
```
Indexes
├─ test_case_id (primary lookup)
├─ evaluation_timestamp (range queries)
├─ status (filtering)
├─ tags (search filtering)
└─ model_version (analysis)

Query Optimization
├─ Projection: Fetch only needed fields
├─ Pagination: 50 records/page
├─ Aggregation pipeline: Server-side calculations
└─ Connection pooling: 20-50 connections
```

---

## 🔗 Integration Patterns

### **1. RAG Pipeline Hook**
```javascript
// In RAG pipeline's testcase generation
const { testcaseEvaluator } = require('../deepeval/evaluators');

async function generateTestCase(query, context) {
  const testcase = await generateTestCase_Logic(query, context);
  
  // Trigger async evaluation (non-blocking)
  testcaseEvaluator.evaluateAsync(testcase)
    .then(result => updateFeedbackLoop(result))
    .catch(err => logger.error('Evaluation failed:', err));
  
  return testcase;
}
```

### **2. Feedback Loop Integration**
```
Evaluation Result
      │
      ▼
┌─────────────────────────────┐
│ Analyze Failure Patterns    │
├─────────────────────────────┤
│ - Failed metrics            │
│ - Common issues             │
│ - Root causes               │
└──────────┬──────────────────┘
           │
           ▼
┌─────────────────────────────┐
│ Generate Recommendations    │
├─────────────────────────────┤
│ - Prompt adjustments        │
│ - Context improvements      │
│ - Model refinements         │
└──────────┬──────────────────┘
           │
           ▼
┌─────────────────────────────┐
│ Update RAG Configuration    │
├─────────────────────────────┤
│ - Store recommendations     │
│ - Update thresholds         │
│ - Retrain if needed         │
└─────────────────────────────┘
```

### **3. Quality Gateway**

```
Post-Generation Quality Check
           │
           ▼
    ┌─────────────────┐
    │  DeepEval Gate  │
    ├─────────────────┤
    │ - All pass?     │
    └────┬────────────┘
         │
    ┌────┴────────────────┐
    │                     │
    NO (Failed)          YES (Passed)
    │                     │
    ▼                     ▼
┌─────────────────┐  ┌──────────────────┐
│ Return + Flag   │  │ Save to Final DB  │
│ Issues          │  │ Use in Production │
└─────────────────┘  └──────────────────┘
```

---

## 📈 Scalability & High Availability

### **Horizontal Scaling**

```
Load Balancer
│
├─ Backend Pod 1
├─ Backend Pod 2
├─ Backend Pod 3
└─ Backend Pod N (auto-scales based on load)

Metrics for Auto-scaling
├─ CPU usage > 70% → Add pod
├─ Memory usage > 80% → Add pod
├─ Queue depth > 500 → Add worker
└─ Response time > 5s → Add pod
```

### **Database Scalability**

```
MongoDB Replica Set
├─ Primary (Write operations)
├─ Secondary 1 (Read replica)
├─ Secondary 2 (Read replica)
└─ Arbiter (Election voting)

Sharding Strategy (Future)
├─ Shard key: evaluation_timestamp
├─ Shard 1: Historical data (archive)
├─ Shard 2: Current month
├─ Shard 3: Latest data
└─ Shard N: Additional shards as needed
```

### **Cache Scalability**

```
Redis Cluster
├─ Node 1 (6379)
├─ Node 2 (6380)
├─ Node 3 (6381)
└─ Replica nodes for each

Data Distribution
├─ Slot 0-5460: Node 1
├─ Slot 5461-10922: Node 2
└─ Slot 10923-16383: Node 3
```

### **Monitoring & Alerting**

```
Key Metrics
├─ Request latency (p50, p95, p99)
├─ Error rate (target: < 0.5%)
├─ Cache hit ratio (target: > 80%)
├─ Database connection pool usage
├─ Batch job success rate
└─ Memory/CPU utilization

Alert Thresholds
├─ Response time > 10s → WARN
├─ Error rate > 1% → ALERT
├─ MongoDB connection pool > 90% → ALERT
├─ Redis memory > 85% → ALERT
└─ Batch failure rate > 5% → ALERT
```

---

## 📋 Deployment Checklist

### **Pre-Deployment**
- [ ] All tests passing (unit + integration)
- [ ] Load testing completed
- [ ] Security audit passed
- [ ] Database migrations prepared
- [ ] Rollback plan documented

### **Deployment**
- [ ] Deploy backend service
- [ ] Deploy frontend application
- [ ] Run database migrations
- [ ] Warm up caches
- [ ] Smoke tests passed

### **Post-Deployment**
- [ ] Monitor metrics for 2 hours
- [ ] Check error logs
- [ ] Verify all endpoints responding
- [ ] Performance within SLA
- [ ] Database replication healthy

---

## 📚 Related Documentation

- **Implementation Plan**: `DEEPEVAL_METRICS_IMPLEMENTATION_PLAN.md`
- **RAG Pipeline Architecture**: `rag_pipeline_mongoDB_enterprise_architecture.md`
- **Testcase Generation**: `test_case_generation_agent_enterprise_architecture.md`
- **Frontend Architecture**: `FRONTEND_RAG_ARCHITECTURE.md`

---

## 🔄 Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | Apr 2026 | Initial enterprise architecture |
| TBD | TBD | Future enhancements |

---

## 👥 Document Approval

- **Author**: AI Architecture Team
- **Reviewed By**: To be confirmed
- **Approved By**: To be confirmed
- **Last Updated**: April 2026
