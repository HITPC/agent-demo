import { EnhancedAgent } from './agents/EnhancedAgent.js';
import { Calculator } from './tools/Calculator.js';
import { Weather } from './tools/Weather.js';
import { Time } from './tools/Time.js';
import { MCPTool } from './tools/MCPTool.js';
import { MCPClient } from './mcp/MCPClient.js';
import { MockLLM } from './llm/MockLLM.js';

class EnhancedAgentDemo {
  constructor() {
    const llm = new MockLLM();
    
    // 创建MCP客户端和工具
    const mcpClient = new MCPClient();
    const mcpTool = new MCPTool(mcpClient);

    const tools = [
      new Calculator(),
      new Weather(), 
      new Time(),
      mcpTool
    ];

    this.agent = new EnhancedAgent(llm, tools);
    
    // 初始化MCP工具
    mcpTool.initialize();
  }

  async runDemo() {
    console.log('🚀 启动增强版Agent演示\n');

    const testCases = [
      '计算125乘以38等于多少？',
      '北京现在的天气怎么样？',
      '现在是什么时间？',
      '如何使用MCP读取文件？',
      '公司的技术支持联系方式是什么？',
      '产品价格是多少？',
      '用MCP搜索人工智能最新发展',
      '如何重置密码？'
    ];

    for (const question of testCases) {
      console.log('='.repeat(60));
      const response = await this.agent.process(question);
      
      // 显示系统状态
      const status = this.agent.getSystemStatus();
      console.log(`\n📊 系统状态: 对话${status.memory.conversationHistory}条, 记忆${status.memory.longTermMemory}条, RAG文档${status.rag.totalDocuments}个`);
      
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
  }

  async interactiveMode() {
    console.log('💬 进入交互模式，输入"退出"结束对话，输入"状态"查看系统状态，输入"清空"清空对话历史\n');
    
    const readline = await import('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    const askQuestion = () => {
      rl.question('👤 你: ', async (input) => {
        if (input.toLowerCase() === '退出') {
          console.log('👋 再见！');
          rl.close();
          return;
        }

        if (input.toLowerCase() === '状态') {
          const status = this.agent.getSystemStatus();
          console.log('\n📊 系统状态:');
          console.log(`   对话历史: ${status.memory.conversationHistory} 条`);
          console.log(`   长期记忆: ${status.memory.longTermMemory} 条`);
          console.log(`   RAG文档: ${status.rag.totalDocuments} 个`);
          console.log(`   可用工具: ${status.tools} 个`);
          askQuestion();
          return;
        }

        if (input.toLowerCase() === '清空') {
          this.agent.clearConversation();
          askQuestion();
          return;
        }

        try {
          const response = await this.agent.process(input);
          console.log(`🤖 Agent: ${response}\n`);
        } catch (error) {
          console.log(`❌ 错误: ${error.message}\n`);
        }

        askQuestion();
      });
    };

    askQuestion();
  }
}

// 运行演示
const demo = new EnhancedAgentDemo();

// 选择运行模式
const mode = process.argv[2] || 'demo';

if (mode === 'interactive') {
  demo.interactiveMode();
} else {
  demo.runDemo();
}