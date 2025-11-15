import { BaseAgent } from './BaseAgent.js';
import { MemoryManager } from '../memory/MemoryManager.js';
import { RAGSystem } from '../rag/RAGSystem.js';

export class EnhancedAgent extends BaseAgent {
  constructor(llm, tools = []) {
    super(llm, tools);
    this.memoryManager = new MemoryManager();
    this.ragSystem = new RAGSystem();
    this.conversationContext = '';
    
    // 初始化RAG系统
    this.ragSystem.initializeWithSampleData();
  }

  async process(input) {
    console.log(`\n🤔 用户输入: "${input}"`);
    
    // 步骤1: 添加上下文到记忆
    this.memoryManager.addToHistory('user', input);
    
    // 步骤2: 检索相关上下文 (RAG)
    const ragContext = await this.getRAGContext(input);
    
    // 步骤3: 检索相关记忆
    const memoryContext = this.getMemoryContext(input);
    
    // 步骤4: 构建完整上下文
    this.conversationContext = this.buildFullContext(ragContext, memoryContext);
    
    // 步骤5: 决策是否使用工具
    const toolDecision = await this.decideToolUse(input, this.conversationContext);
    
    let finalResponse;
    
    if (toolDecision.useTool) {
      console.log(`🔧 决定使用工具: ${toolDecision.toolName}`);
      
      // 步骤6: 执行工具
      const toolResult = await this.executeTool(
        toolDecision.toolName, 
        toolDecision.toolInput
      );
      
      console.log(`📊 工具执行结果: ${toolResult}`);
      
      // 步骤7: 基于工具结果和上下文生成最终回复
      finalResponse = await this.generateContextAwareResponse(
        input, 
        toolResult, 
        this.conversationContext
      );
    } else {
      // 直接基于上下文生成回复
      finalResponse = await this.generateContextAwareResponse(
        input, 
        null, 
        this.conversationContext
      );
    }
    
    // 步骤8: 保存回复到记忆
    this.memoryManager.addToHistory('assistant', finalResponse);
    
    // 步骤9: 提取重要信息到长期记忆
    this.extractToLongTermMemory(input, finalResponse);
    
    console.log(`🤖 最终回复: ${finalResponse}`);
    return finalResponse;
  }

  // RAG上下文检索
  async getRAGContext(query) {
    const ragResult = await this.ragSystem.query(query);
    
    if (ragResult.hasResults) {
      console.log('📚 RAG检索到相关文档');
      return ragResult.context;
    } else {
      console.log('📚 RAG未找到相关文档');
      return '没有找到相关的知识库信息。';
    }
  }

  // 记忆上下文检索
  getMemoryContext(query) {
    const recentContext = this.memoryManager.getRecentContext(3);
    const memorySearch = this.memoryManager.searchMemories(query);
    
    let context = '最近的对话:\n';
    recentContext.forEach(msg => {
      context += `${msg.role}: ${msg.content}\n`;
    });
    
    if (memorySearch.length > 0) {
      context += '\n相关记忆:\n';
      memorySearch.forEach(memory => {
        context += `- ${memory.value}\n`;
      });
    }
    
    return context;
  }

  // 构建完整上下文
  buildFullContext(ragContext, memoryContext) {
    return `
当前对话上下文:
${memoryContext}

相关知识库信息:
${ragContext}

请基于以上上下文信息回应用户问题。
`.trim();
  }

  // 增强的决策逻辑
  async decideToolUse(input, context) {
    const toolsDescription = this.getAvailableTools()
      .map(tool => `${tool.name}: ${tool.description}`)
      .join('\n');

    // 检查MCP工具的特殊处理
    const mcpTool = this.tools.get('mcp_tool');
    if (mcpTool) {
      const mcpToolsDesc = mcpTool.getMCPToolsDescription();
      toolsDescription += `\n\nMCP可用工具:\n${mcpToolsDesc}`;
    }

    const prompt = `
基于用户问题和上下文信息决定是否需要使用工具。

可用工具:
${toolsDescription}

用户问题: "${input}"
上下文信息: ${context}

请分析是否需要使用工具，如果需要，选择最合适的工具。

请以JSON格式回复:
{
  "useTool": true/false,
  "toolName": "工具名称" (如果useTool为true),
  "toolInput": "工具输入参数" (如果useTool为true),
  "reasoning": "决策理由，包括为什么选择这个工具"
}
`;

    const response = await this.llm.generate(prompt);
    
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (error) {
      console.log('无法解析工具决策JSON，使用备用逻辑');
    }

    return this.fallbackToolDecision(input);
  }

  // 生成基于上下文的回复
  async generateContextAwareResponse(originalInput, toolResult, context) {
    let prompt = `
基于以下上下文信息回答用户问题。

用户问题: "${originalInput}"
上下文信息: ${context}
`;

    if (toolResult) {
      prompt += `\n工具执行结果: "${toolResult}"`;
    }

    prompt += `\n\n请生成一个自然、友好且基于上下文的回复。`;

    return await this.llm.generate(prompt);
  }

  // 提取信息到长期记忆
  extractToLongTermMemory(input, response) {
    // 简单的关键词提取逻辑
    const importantKeywords = ['联系方式', '价格', '密码', 'API', '重要'];
    
    for (const keyword of importantKeywords) {
      if (input.includes(keyword) || response.includes(keyword)) {
        const memoryKey = `memory_${Date.now()}`;
        this.memoryManager.addToLongTermMemory(
          memoryKey, 
          `用户询问关于"${keyword}"的信息: ${input} - 回复: ${response.substring(0, 100)}...`,
          2 // 较高重要性
        );
        console.log(`💾 已保存到长期记忆: ${keyword}`);
        break;
      }
    }
  }

  // 获取系统状态
  getSystemStatus() {
    return {
      memory: {
        conversationHistory: this.memoryManager.conversationHistory.length,
        longTermMemory: this.memoryManager.longTermMemory.size
      },
      rag: this.ragSystem.getStats(),
      tools: this.getAvailableTools().length
    };
  }

  // 清空对话历史
  clearConversation() {
    this.memoryManager.clearConversationHistory();
    this.conversationContext = '';
    console.log('🗑️ 对话历史已清空');
  }
}