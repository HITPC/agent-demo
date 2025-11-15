// 简单的内存向量存储实现
export class SimpleVectorStore {
  constructor() {
    this.vectors = new Map();
    this.documents = new Map();
  }

  // 简单的文本向量化（实际应用中应该使用真正的嵌入模型）
  async embedText(text) {
    // 这是一个简化的向量生成，实际应该使用嵌入模型如OpenAI embeddings
    const words = text.toLowerCase().split(/\s+/).filter(word => word.length > 2);
    const vector = new Array(50).fill(0); // 50维向量
    
    words.forEach(word => {
      const hash = this.stringHash(word);
      const index = hash % 50;
      vector[index] += 1;
    });
    
    // 归一化
    const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
    return magnitude > 0 ? vector.map(val => val / magnitude) : vector;
  }

  // 字符串哈希函数
  stringHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 转换为32位整数
    }
    return Math.abs(hash);
  }

  // 添加文档到向量存储
  async addDocument(id, text, metadata = {}) {
    const vector = await this.embedText(text);
    this.vectors.set(id, vector);
    this.documents.set(id, { text, metadata, vector });
  }

  // 相似度搜索
  async similaritySearch(query, limit = 3) {
    const queryVector = await this.embedText(query);
    const results = [];

    for (const [id, doc] of this.documents.entries()) {
      const similarity = this.cosineSimilarity(queryVector, doc.vector);
      results.push({
        id,
        text: doc.text,
        metadata: doc.metadata,
        similarity
      });
    }

    return results
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit)
      .filter(result => result.similarity > 0.1); // 过滤低相似度结果
  }

  // 计算余弦相似度
  cosineSimilarity(vecA, vecB) {
    if (vecA.length !== vecB.length) return 0;
    
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  // 批量添加文档
  async addDocuments(documents) {
    for (const doc of documents) {
      await this.addDocument(doc.id, doc.text, doc.metadata);
    }
  }

  // 获取所有文档
  getAllDocuments() {
    return Array.from(this.documents.values());
  }
}