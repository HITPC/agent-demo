export class MemoryManager {
  constructor() {
    this.conversationHistory = [];
    this.longTermMemory = new Map(); // 长期记忆存储
    this.maxHistoryLength = 20; // 最大对话历史长度
  }

  // 添加上下文到对话历史
  addToHistory(role, content, metadata = {}) {
    const message = {
      id: this.generateId(),
      role,
      content,
      timestamp: new Date().toISOString(),
      metadata
    };

    this.conversationHistory.push(message);

    // 限制历史长度
    if (this.conversationHistory.length > this.maxHistoryLength) {
      this.conversationHistory = this.conversationHistory.slice(-this.maxHistoryLength);
    }

    return message;
  }

  // 获取最近的对话上下文
  getRecentContext(count = 5) {
    return this.conversationHistory.slice(-count);
  }

  // 获取完整的对话历史
  getFullHistory() {
    return [...this.conversationHistory];
  }

  // 添加强记忆到长期记忆
  addToLongTermMemory(key, value, importance = 1) {
    this.longTermMemory.set(key, {
      value,
      importance,
      lastAccessed: new Date().toISOString(),
      accessCount: 0
    });
  }

  // 从长期记忆中检索
  retrieveFromLongTermMemory(key) {
    const memory = this.longTermMemory.get(key);
    if (memory) {
      memory.accessCount++;
      memory.lastAccessed = new Date().toISOString();
    }
    return memory ? memory.value : null;
  }

  // 搜索相关记忆
  searchMemories(query) {
    const results = [];
    for (const [key, memory] of this.longTermMemory.entries()) {
      if (key.includes(query) || memory.value.includes(query)) {
        results.push({
          key,
          value: memory.value,
          relevance: this.calculateRelevance(query, key, memory.value),
          importance: memory.importance
        });
      }
    }
    return results.sort((a, b) => b.relevance - a.relevance).slice(0, 3);
  }

  // 计算相关性
  calculateRelevance(query, key, value) {
    const text = `${key} ${value}`.toLowerCase();
    const queryTerms = query.toLowerCase().split(' ');
    
    let score = 0;
    queryTerms.forEach(term => {
      if (text.includes(term)) {
        score += 1;
      }
    });
    
    return score / queryTerms.length;
  }

  // 清空对话历史
  clearConversationHistory() {
    this.conversationHistory = [];
  }

  generateId() {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // 获取对话摘要
  getConversationSummary() {
    if (this.conversationHistory.length === 0) {
      return "对话历史为空";
    }

    const userMessages = this.conversationHistory
      .filter(msg => msg.role === 'user')
      .slice(-3)
      .map(msg => msg.content);

    return `最近对话主题: ${userMessages.join('; ')}`;
  }
}