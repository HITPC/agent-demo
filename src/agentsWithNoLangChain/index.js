import { ToolUsingAgent } from './agents/ToolUsingAgent.js';
import { Calculator } from './tools/Calculator.js';
import { Weather } from './tools/Weather.js';
import { Time } from './tools/Time.js';
import { MockLLM } from './llm/MockLLM.js';
// import { OpenAIProvider } from './llm/OpenAIProvider.js';

class SimpleAgentDemo {
  constructor() {
    // 使用模拟LLM（不需要API密钥）
    const llm = new MockLLM();
    
    // 如果要使用真实的OpenAI，取消注释下面这行并添加你的API密钥
    // const llm = new OpenAIProvider('your-api-key-here');

    const tools = [
      new Calculator(),
      new Weather(),
      new Time()
    ];

    this.agent = new ToolUsingAgent(llm, tools);
  }

  async runDemo() {
    console.log('🚀 启动简单Agent演示\n');

    const testCases = [
      '计算125乘以38等于多少？',
      '北京现在的天气怎么样？',
      '现在是什么时间？',
      '你好，请告诉我深圳的天气',
      '帮我计算一下45加67再乘以2等于多少'
    ];

    for (const question of testCases) {
      console.log('='.repeat(50));
      const response = await this.agent.process(question);
      console.log(`🤖 最终回复: ${response}\n`);
      
      // 添加延迟，避免输出太快
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  async interactiveMode() {
    console.log('💬 进入交互模式，输入"退出"结束对话\n');
    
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
const demo = new SimpleAgentDemo();

// 选择运行模式
const mode = process.argv[2] || 'demo';

if (mode === 'interactive') {
  demo.interactiveMode();
} else {
  demo.runDemo();
}