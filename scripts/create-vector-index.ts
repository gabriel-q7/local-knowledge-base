/**
 * Run this script once after setting up MongoDB to create the vector search index.
 *
 * IMPORTANT: $vectorSearch requires a specific index type that Mongoose cannot
 * create automatically. You must run this script manually.
 *
 * Requirements:
 *   - MongoDB Atlas, OR
 *   - Local MongoDB 7.0+ with --setParameter "enableTestCommands=1"
 *
 * Usage:
 *   npx ts-node scripts/create-vector-index.ts
 *
 * Or with Atlas CLI:
 *   atlas clusters search indexes create --clusterName <name> --file scripts/vector-index.json
 */

const { MongoClient } = require('mongodb');
require('dotenv').config();

async function createVectorIndex() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/knowledge-base';
  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log('Connected to MongoDB');

    const db = client.db();
    const collection = db.collection('chunks');

    // Create the vector search index
    // nomic-embed-text produces 768-dimensional vectors
    // cosine similarity is standard for semantic search
    const indexDefinition = {
      name: 'embedding_index',
      type: 'vectorSearch',
      definition: {
        fields: [
          {
            type: 'vector',
            path: 'embedding',
            numDimensions: 768,
            similarity: 'cosine',
          },
          // Optional: add filter fields for pre-filtering before vector search
          // {
          //   type: 'filter',
          //   path: 'source',
          // },
        ],
      },
    };

    await collection.createSearchIndex(indexDefinition);
    console.log('✅ Vector search index created: embedding_index');
    console.log('Note: Index may take a few minutes to become active on Atlas.');
  } catch (err) {
    if (err.codeName === 'IndexAlreadyExists') {
      console.log('ℹ️  Index already exists, skipping.');
    } else {
      console.error('❌ Error creating index:', err);
      process.exit(1);
    }
  } finally {
    await client.close();
  }
}

createVectorIndex();
