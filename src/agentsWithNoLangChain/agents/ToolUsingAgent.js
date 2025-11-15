import { BaseAgent } from './BaseAgent.js';

export class ToolUsingAgent extends BaseAgent {
  constructor(llm, tools = []) {
    super(llm, tools);
    this.conversationHistory = [];
  }

  async process(input) {
    console.log(`🤔 用户输入: "${input}"`);
    
    // 将对话历史和新输入组合
    this.conversationHistory.push({ role: 'user', content: input });
    
    // 步骤1: 决定是否需要使用工具
    const toolDecision = await this.decideToolUse(input);
    
    if (toolDecision.useTool) {
      console.log(`🔧 决定使用工具: ${toolDecision.toolName}`);
      
      // 步骤2: 执行工具
      const toolResult = await this.executeTool(
        toolDecision.toolName, 
        toolDecision.toolInput
      );
      
      console.log(`📊 工具执行结果: ${toolResult}`);
      
      // 步骤3: 基于工具结果生成最终回复
      const finalResponse = await this.generateFinalResponse(input, toolResult);
      
      this.conversationHistory.push({ role: 'assistant', content: finalResponse });
      return finalResponse;
    } else {
      // 直接生成回复
      const response = await this.llm.generate(input);
      this.conversationHistory.push({ role: 'assistant', content: response });
      return response;
    }
  }

  async decideToolUse(input) {
    const toolsDescription = this.getAvailableTools()
      .map(tool => `${tool.name}: ${tool.description}`)
      .join('\n');

    const prompt = `
分析用户的问题并决定是否需要使用工具。

可用工具:
${toolsDescription}

用户问题: "${input}"

请以JSON格式回复:
{
  "useTool": true/false,
  "toolName": "工具名称" (如果useTool为true),
  "toolInput": "工具输入参数" (如果useTool为true),
  "reasoning": "决策理由"
}

如果不需要工具，直接回复用户问题。
`;

    const response = await this.llm.generate(prompt);
    
    try {
      // 尝试解析JSON响应
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (error) {
      console.log('无法解析工具决策JSON，使用默认逻辑');
    }

    // 备用逻辑：简单关键词匹配
    return this.fallbackToolDecision(input);
  }

  fallbackToolDecision(input) {
    const lowerInput = input.toLowerCase();
    
    // 简单的关键词匹配逻辑
    if (lowerInput.includes('计算') || lowerInput.includes('加') || 
        lowerInput.includes('减') || lowerInput.includes('乘') || lowerInput.includes('除')) {
      return {
        useTool: true,
        toolName: 'calculator',
        toolInput: input,
        reasoning: '检测到数学计算需求'
      };
    }
    
    if (lowerInput.includes('天气')) {
      return {
        useTool: true,
        toolName: 'weather',
        toolInput: this.extractCity(input),
        reasoning: '检测到天气查询需求'
      };
    }
    
    if (lowerInput.includes('时间')) {
      return {
        useTool: true,
        toolName: 'time',
        toolInput: '',
        reasoning: '检测到时间查询需求'
      };
    }

    return {
      useTool: false,
      reasoning: '不需要使用工具'
    };
  }

  extractCity(input) {
    // 简单的城市提取逻辑
    const cities = ['北京', '上海', '广州', '深圳', '杭州', '成都'];
    for (const city of cities) {
      if (input.includes(city)) {
        return city;
      }
    }
    return '北京'; // 默认城市
  }

  async executeTool(toolName, toolInput) {
    const tool = this.tools.get(toolName);
    if (!tool) {
      return `错误：找不到工具 ${toolName}`;
    }

    try {
      return await tool.execute(toolInput);
    } catch (error) {
      return `工具执行错误: ${error.message}`;
    }
  }

  async generateFinalResponse(originalInput, toolResult) {
    const prompt = `
基于工具执行结果回答用户问题。

用户原始问题: "${originalInput}"
工具执行结果: "${toolResult}"

请生成一个自然、友好的回复，直接回答用户的问题。
`;

    return await this.llm.generate(prompt);
  }
}