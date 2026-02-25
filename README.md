# 🧠 Local Knowledge Base

A self-hosted RAG system — ingest documents, ask questions, get AI-powered answers grounded in your own data.

Built with **NestJS · TypeScript · Ollama · MongoDB** (vector search).

## Quick Start

```bash
# 1. Pull Ollama models
ollama pull nomic-embed-text
ollama pull ministral-3:3b

# 2. Start MongoDB with vector search support
docker-compose up -d

# 3. Install & configure
npm install
cp .env.example .env

# 4. Create vector search index (required once)
npx ts-node scripts/create-vector-index.ts

# 5. Run
npm run start:dev
```

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Check Ollama + MongoDB connectivity |
| `POST` | `/api/ingest` | Chunk, embed, and store a document |
| `POST` | `/api/chat` | Ask a question (SSE streaming response) |
| `GET` | `/api/logs` | View query history and retrieval metrics |

## Project Structure

```
src/
  ollama/          # Typed Ollama API client
  ingest/          # Text chunking + embedding pipeline
  chat/            # RAG pipeline + SSE streaming
  vector-search/   # MongoDB $vectorSearch abstraction
  database/        # Mongoose schemas
  common/          # Shared pipes and interceptors
```

## Learning Path

See **[MILESTONES.md](./MILESTONES.md)** for a structured learning guide with 6 milestones.
