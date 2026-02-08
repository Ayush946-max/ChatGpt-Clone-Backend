const { Pinecone } = require("@pinecone-database/pinecone");

const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });

const cohortGptIndex = pc.index("cohort-chat-gpt");

async function createMemory({ vectors, metadata, messageId }) {

    const serializedMetadata = {};
    for (const [key, value] of Object.entries(metadata || {})) {
      if (value && typeof value === "object" && value.toString) {
        serializedMetadata[key] = value.toString();
      } else {
        serializedMetadata[key] = value;
      }
    }

    await cohortGptIndex.upsert({
      records:  [
            {
                id: messageId.toString(),
                values: vectors,
                metadata: serializedMetadata,
            },
        ]
    });
}

async function queryMemory({ queryVector, limit = 5, metadata }) {

    const serializedMetadata = {};
    if (metadata) {
      for (const [key, value] of Object.entries(metadata)) {
        if (value && typeof value === "object" && value.toString) {
          serializedMetadata[key] = value.toString();
        } else {
          serializedMetadata[key] = value;
        }
      }
    }

  const data = await cohortGptIndex.query({
    vector: queryVector,
    topK: limit,
    filter: Object.keys(serializedMetadata).length > 0 ? serializedMetadata : undefined,
    includeMetadata: true,
  });
  return data.matches;
}

module.exports = {
  createMemory,
  queryMemory,
};
