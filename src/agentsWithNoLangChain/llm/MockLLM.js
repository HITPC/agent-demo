export class MockLLM {
  constructor() {
    this.responses = new Map();
    this.setupDefaultResponses();
  }

  setupDefaultResponses() {
    // 设置一些默认的响应模式
    this.responses.set('tool_decision', `{
  "useTool": true,
  "toolName": "calculator",
  "toolInput": "125 * 38",
  "reasoning": "用户需要进行数学计算"
}`);

    this.responses.set('greeting', '你好！我是一个AI助手，很高兴为你服务。');
    this.responses.set('unknown', '我理解你的问题了，让我来帮你处理。');
  }

  async generate(prompt) {
    console.log('🧠 LLM 接收提示:', prompt.substring(0, 100) + '...');
    
    // 模拟网络延迟
    await this.delay(500 + Math.random() * 1000);

    // 简单的关键词匹配响应
    if (prompt.includes('分析用户的问题并决定是否需要使用工具')) {
      if (prompt.includes('计算') || prompt.includes('加') || prompt.includes('乘')) {
        return this.responses.get('tool_decision');
      } else if (prompt.includes('你好') || prompt.includes('嗨')) {
        return this.responses.get('greeting');
      }
    }

    if (prompt.includes('基于工具执行结果回答用户问题')) {
      if (prompt.includes('4750')) {
        return '125乘以38的计算结果是4750。';
      }
      return '根据查询结果：' + prompt.split('工具执行结果: "')[1]?.split('"')[0] || '操作已完成。';
    }

    return this.responses.get('unknown');
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}