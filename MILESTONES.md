# 🧠 Local Knowledge Base — Learning Milestones

A self-hosted RAG (Retrieval-Augmented Generation) system built with NestJS, Ollama, MongoDB, and TypeScript.

---

## Before You Start

**Prerequisites — install these first:**

```bash
# 1. Ollama
curl -fsSL https://ollama.com/install.sh | sh

# 2. Pull the models you'll use
ollama pull nomic-embed-text   # embedding model (768 dims)
ollama pull ministral-3:3b             # chat model

# 3. Start local MongoDB with vector search support
docker-compose up -d

# 4. Install dependencies
npm install

# 5. Copy environment file
cp .env.example .env
```

**Verify everything works:**
```bash
curl http://localhost:11434/api/tags      # Ollama is running
curl http://localhost:27017              # MongoDB is running
npm run start:dev                        # NestJS starts without errors
```

---

## Milestone 1 — Foundation & Connectivity

**Goal:** Get all services talking to each other. No AI magic yet — just wiring.

### Learning Objectives
- Understand how `ConfigModule` makes `.env` variables available via DI
- Learn how `HttpModule` + `firstValueFrom` bridges Axios observables with async/await
- Understand NestJS module boundaries: why `OllamaModule` exports `OllamaService`
- See how Mongoose connects to MongoDB via `MongooseModule.forRootAsync`

### Tasks

**1.1 — Health check route**

Add a `GET /api/health` endpoint that returns:
```json
{
  "app": "ok",
  "ollama": { "ok": true, "models": ["nomic-embed-text:latest", "ministral-3:3b:latest"] },
  "mongo": "connected"
}
```

Use `OllamaService.healthCheck()` (already implemented) and `mongoose.connection.readyState`.

**1.2 — Test embedding generation**

Write a one-off test script (`scripts/test-embed.ts`) that:
1. Calls `OllamaService.embed("Hello, world")`
2. Logs the vector length (should be 768)
3. Logs the first 5 values of the vector

This confirms the embedding model is working before you write any database code.

**1.3 — Understand the module graph**

Draw (on paper or in a tool) the dependency graph:
```
AppModule
  ├── DatabaseModule  → MongooseModule
  ├── OllamaModule    → HttpModule
  ├── VectorSearchModule → OllamaModule, DatabaseModule
  ├── IngestModule    → OllamaModule, DatabaseModule
  └── ChatModule      → OllamaModule, VectorSearchModule
```

Ask yourself: why is `VectorSearchModule` separate from `ChatModule`?

### ✅ Done When
- `GET /api/health` returns 200 with all services connected
- You can see 768-dimensional vectors logged from Ollama
- You understand why `exports` exists in NestJS modules

---

## Milestone 2 — Ingestion Pipeline

**Goal:** Take raw text → chunk it → embed each chunk → store in MongoDB.

### Learning Objectives
- Understand text chunking strategies and their tradeoffs
- Learn how MongoDB stores and indexes high-dimensional vectors
- Understand why the vector index cannot be created via Mongoose
- See the performance characteristics of sequential vs. parallel embedding

### Tasks

**2.1 — Create the vector search index**

Run the setup script:
```bash
npx ts-node scripts/create-vector-index.ts
```

Then verify the index exists in MongoDB:
```bash
mongosh mongodb://localhost:27017/knowledge-base
> db.chunks.getSearchIndexes()
```

**2.2 — Ingest your first document**

```bash
curl -X POST http://localhost:3000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "text": "NestJS is a framework for building efficient, scalable Node.js server-side applications. It uses TypeScript and combines elements of OOP, FP, and FRP. Under the hood, NestJS uses Express by default, but can be configured to use Fastify instead.",
    "source": "nestjs-intro"
  }'
```

Inspect the saved document in MongoDB:
```bash
db.chunks.find({ source: "nestjs-intro" }).pretty()
```

Note the `embedding` field — it's an array of 768 floats.

**2.3 — Experiment with chunking**

In `IngestService.chunkText()`, try different parameters:
- `chunkSize: 200, overlap: 20` — smaller chunks, more precise retrieval
- `chunkSize: 1000, overlap: 100` — larger chunks, more context per result
- No overlap (`overlap: 0`) — observe where context breaks

Ingest the same text with each config and compare chunk counts.

**2.4 — Implement parallel embedding (optimization)**

The current implementation embeds chunks sequentially. Replace the `for` loop with `Promise.all`:

```typescript
const embeddings = await Promise.all(
  chunks.map(chunk => this.ollamaService.embed(chunk))
);
```

Measure the time difference with 10+ chunks. What's the tradeoff?
> Hint: Ollama runs locally — does parallelism help or cause contention?

### ✅ Done When
- Vector index exists and is active
- `POST /api/ingest` stores chunks with 768-dim embeddings in MongoDB
- You've experimented with at least 2 chunking configurations
- You understand why overlap exists

---

## Milestone 3 — Vector Search & RAG Chat

**Goal:** Embed a question → find similar chunks → build a prompt → stream the answer.

### Learning Objectives
- Understand cosine similarity and what "semantic search" actually means
- Learn how `$vectorSearch` aggregation works in MongoDB
- Understand Server-Sent Events (SSE) and how NestJS's `@Sse()` + `Observable` power it
- Learn the RAG prompt structure: system context + user question

### Tasks

**3.1 — Test vector search directly**

Write a script (`scripts/test-search.ts`) that:
1. Embeds the query `"What framework uses TypeScript?"`
2. Calls `VectorSearchService.findSimilar()` with that embedding
3. Logs the returned chunks and their similarity scores

The chunk about NestJS from Milestone 2 should appear with a high score (> 0.85).

**3.2 — Test the chat endpoint**

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{ "question": "What is NestJS built on top of?" }' \
  --no-buffer
```

You should see tokens streaming in the terminal. Each line is an SSE event:
```
data: "NestJS"
data: " is"
data: " built"
...
```

**3.3 — Understand `numCandidates`**

In `VectorSearchService.findSimilar()`, `numCandidates` controls the HNSW graph search breadth.

Research: what is HNSW? Why does a higher `numCandidates` improve recall at the cost of latency?

Try `numCandidates: 10` vs `numCandidates: 200` and measure query time.

**3.4 — Experiment with the RAG prompt**

In `ChatService.buildMessages()`, modify the system prompt to:
- Force the LLM to cite its source by name
- Respond only in bullet points
- Refuse to answer if confidence is low

Observe how prompt changes affect output quality. This is **prompt engineering** — a core AI engineering skill.

**3.5 — Build a simple CLI client**

Write a small Node.js script that sends a question and prints tokens as they stream:
```typescript
// scripts/chat-client.ts
const response = await fetch('http://localhost:3000/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ question: process.argv[2] }),
});
// read the SSE stream and print tokens
```

### ✅ Done When
- `$vectorSearch` returns relevant chunks for a semantically similar query
- Chat endpoint streams tokens in real time
- You understand the relationship between `numCandidates`, recall, and latency
- You've changed the prompt and observed the effect on response quality

---

## Milestone 4 — Observability & Evaluation

**Goal:** Instrument the RAG pipeline to understand what's actually happening.

### Learning Objectives
- Learn what metrics matter in RAG systems (retrieval quality, latency, relevance)
- Understand NestJS interceptors as cross-cutting concerns
- Learn the difference between operational metrics (latency) and quality metrics (relevance)
- Introduce the concept of RAG evaluation

### Tasks

**4.1 — Log query results to MongoDB**

Extend `ChatService` to save a `QueryLog` document after each chat:
```typescript
await this.queryLogModel.create({
  question: dto.question,
  latencyMs: Date.now() - start,
  retrievedChunkIds: chunks.map(c => c._id),
  similarityScores: chunks.map(c => c.score),
  responseSnippet: firstToken, // capture the first token
});
```

**4.2 — Add a query logs endpoint**

Create `GET /api/logs` that returns recent query logs with pagination.
Add it to a new `LogsModule` — practice the full NestJS module creation flow.

**4.3 — Analyze retrieval quality**

After ingesting several documents and asking 10+ questions, query your logs:
```bash
# Average similarity score of retrieved chunks
db.querylogs.aggregate([
  { $unwind: "$similarityScores" },
  { $group: { _id: null, avgScore: { $avg: "$similarityScores" } } }
])
```

Questions to answer:
- What's your average top-1 similarity score?
- Are there questions where the score is low (< 0.7) but the answer is still good?
- Are there questions where the score is high (> 0.9) but the answer is wrong?

**4.4 — Implement the logging interceptor globally**

Register `LoggingInterceptor` in `AppModule` as a global interceptor:
```typescript
{ provide: APP_INTERCEPTOR, useClass: LoggingInterceptor }
```

Extend it to also log the body of `POST /api/chat` requests (the question).

### ✅ Done When
- Every chat query is logged to MongoDB with timing and retrieval scores
- You can retrieve and analyze query logs via API
- You've identified at least one case where high similarity score ≠ good answer
- Global logging interceptor is active

---

## Milestone 5 — Advanced Retrieval

**Goal:** Improve retrieval quality with smarter strategies.

### Learning Objectives
- Understand why naive RAG fails and how to fix it
- Learn hybrid search (vector + keyword)
- Understand re-ranking as a retrieval quality improvement
- Learn about the "lost in the middle" problem in LLM context

### Tasks

**5.1 — Add source filtering**

Add a `source` filter field to the vector index (update `create-vector-index.ts`).
Then extend `VectorSearchService` to accept an optional `source` filter:
```typescript
async findSimilar(embedding: number[], topK = 5, source?: string)
```

This lets users ask "what does the NestJS docs say about..." and only search that source.

**5.2 — Implement score threshold filtering**

Uncomment and test `findSimilarAboveThreshold()` in `VectorSearchService`.
Find the minimum score threshold where retrieved chunks are always relevant for your data.

**5.3 — Hybrid search (stretch)**

Combine `$vectorSearch` with a text search on `content`:
```typescript
// After vector search, also run:
const textResults = await this.chunkModel.find({
  $text: { $search: question }
}).limit(topK);

// Merge and deduplicate results
```

Compare the quality of pure vector search vs. hybrid search for keyword-heavy queries.

**5.4 — Context window management**

The LLM has a context window limit. Add logic to `ChatService` to:
1. Count approximate tokens in the context (rough estimate: chars / 4)
2. Truncate or prioritize chunks if the total exceeds a threshold (e.g., 3000 tokens)
3. Log when truncation occurs

### ✅ Done When
- Source filtering works in vector search queries
- Score threshold filtering is tested and tuned
- You understand when hybrid search helps vs. pure vector search
- Context is never silently truncated by the LLM

---

## Milestone 6 — Agentic Tool Use (Stretch)

**Goal:** Let the LLM decide *when* to search the knowledge base.

### Learning Objectives
- Understand the agent loop: observe → think → act → observe
- Learn how tool calling works with local models
- Understand the difference between RAG (always retrieve) and agents (retrieve when needed)
- Learn about prompt design for tool calling

### Tasks

**6.1 — Create an AgentModule**

```
src/agent/
  agent.module.ts
  agent.service.ts   # the tool loop
  agent.controller.ts
  tools/
    search-kb.tool.ts
    answer.tool.ts
```

**6.2 — Implement a basic tool loop**

```typescript
// Simplified agent loop
while (iterations < maxIterations) {
  const response = await ollama.chat([
    systemPrompt,  // lists available tools and their schemas
    ...history,
    { role: 'user', content: question }
  ]);

  const toolCall = parseToolCall(response); // extract JSON tool call

  if (toolCall.tool === 'search_kb') {
    const results = await vectorSearchService.findSimilar(...);
    history.push({ role: 'tool', content: JSON.stringify(results) });
  } else if (toolCall.tool === 'answer') {
    return toolCall.answer; // done
  }
}
```

**6.3 — Compare agent vs. RAG**

For 20 questions, run both the RAG endpoint and the agent endpoint.
Note cases where:
- Agent correctly decides not to search (question is general knowledge)
- Agent searches multiple times before answering
- RAG retrieves irrelevant chunks that confuse the LLM

### ✅ Done When
- Agent can choose to search or answer directly based on the question
- You've observed the agent making multi-step decisions
- You can articulate when to use RAG vs. agents

---

## Reference

### Useful MongoDB Queries

```bash
mongosh mongodb://localhost:27017/knowledge-base

# Count chunks per source
db.chunks.aggregate([{ $group: { _id: "$source", count: { $sum: 1 } } }])

# View a chunk's embedding (first 5 values)
db.chunks.findOne({}, { content: 1, embedding: { $slice: 5 } })

# Average query latency
db.querylogs.aggregate([{ $group: { _id: null, avg: { $avg: "$latencyMs" } } }])

# Queries with low retrieval scores (potential retrieval failures)
db.querylogs.find({ "similarityScores.0": { $lt: 0.7 } })
```

### Ollama REST API Reference

```bash
# List available models
curl http://localhost:11434/api/tags

# Generate an embedding
curl -X POST http://localhost:11434/api/embeddings \
  -d '{"model": "nomic-embed-text", "prompt": "Hello world"}'

# Chat (non-streaming)
curl -X POST http://localhost:11434/api/chat \
  -d '{"model": "ministral-3:3b", "messages": [{"role": "user", "content": "Hi"}], "stream": false}'
```

### Key Concepts Glossary

| Term | Definition |
|------|-----------|
| **Embedding** | A vector representation of text where semantic similarity = geometric proximity |
| **Chunking** | Splitting long text into smaller pieces that fit in an embedding model's context |
| **Vector Search** | Finding the nearest vectors in a high-dimensional space (approximate) |
| **HNSW** | Hierarchical Navigable Small World — the graph algorithm powering fast vector search |
| **Cosine Similarity** | Measures the angle between two vectors; 1 = identical direction, 0 = unrelated |
| **RAG** | Retrieval-Augmented Generation — grounding LLM responses in retrieved documents |
| **SSE** | Server-Sent Events — one-way HTTP streaming from server to client |
| **numCandidates** | How many vectors MongoDB pre-filters before selecting the final top-K |
| **Context Window** | The maximum number of tokens an LLM can process at once |
