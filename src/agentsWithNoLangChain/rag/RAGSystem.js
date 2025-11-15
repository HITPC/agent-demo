import { SimpleVectorStore } from '../memory/VectorStore.js';

export class RAGSystem {
  constructor() {
    this.vectorStore = new SimpleVectorStore();
    this.documents = [];
  }

  // 初始化示例文档
  async initializeWithSampleData() {
    const sampleDocuments = [
      {
        id: 'doc_1',
        text: '我们公司提供人工智能解决方案，包括自然语言处理、计算机视觉和机器学习服务。',
        metadata: { type: 'company_info', category: 'services' }
      },
      {
        id: 'doc_2', 
        text: '技术支持联系方式：电话 400-123-4567，邮箱 support@company.com，工作时间周一至周五 9:00-18:00。',
        metadata: { type: 'contact', category: 'support' }
      },
      {
        id: 'doc_3',
        text: '产品价格标准：基础版每月99元，专业版每月199元，企业版需联系销售定制报价。',
        metadata: { type: 'pricing', category: 'sales' }
      },
      {
        id: 'doc_4',
        text: '常见问题：如何重置密码？在登录页面点击"忘记密码"，按照邮件指引完成重置。',
        metadata: { type: 'faq', category: 'support' }
      },
      {
        id: 'doc_5',
        text: 'API使用文档：所有API请求都需要在Header中包含Authorization: Bearer {API_KEY}。',
        metadata: { type: 'documentation', category: 'technical' }
      }
    ];

    await this.vectorStore.addDocuments(sampleDocuments);
    this.documents.push(...sampleDocuments);
    console.log('📚 RAG系统已加载示例文档');
  }

  // 查询相关文档
  async query(query, limit = 3) {
    const results = await this.vectorStore.similaritySearch(query, limit);
    
    if (results.length === 0) {
      return {
        hasResults: false,
        context: '没有找到相关文档信息。',
        documents: []
      };
    }

    const context = results.map(result => 
      `[相关文档] ${result.text} (相似度: ${result.similarity.toFixed(2)})`
    ).join('\n');

    return {
      hasResults: true,
      context,
      documents: results
    };
  }

  // 添加新文档
  async addDocument(text, metadata = {}) {
    const id = `doc_${Date.now()}`;
    await this.vectorStore.addDocument(id, text, metadata);
    this.documents.push({ id, text, metadata });
    return id;
  }

  // 获取文档统计
  getStats() {
    return {
      totalDocuments: this.documents.length,
      categories: this.getDocumentCategories()
    };
  }

  // 获取文档分类统计
  getDocumentCategories() {
    const categories = {};
    this.documents.forEach(doc => {
      const category = doc.metadata.category || 'unknown';
      categories[category] = (categories[category] || 0) + 1;
    });
    return categories;
  }
}