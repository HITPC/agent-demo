import { ChatOpenAI } from "@langchain/openai";
import { initializeAgentExecutorWithOptions } from "langchain/agents";
import { Calculator } from "langchain/tools/calculator";
import { BufferMemory } from "langchain/memory";
import { DynamicTool } from "@langchain/core/tools";

class AdvancedAgent {
  constructor() {
    this.llm = new ChatOpenAI({
      temperature: 0.7,
      modelName: "gpt-3.5-turbo"
    });
    
    // 创建更多自定义工具
    this.tools = [
      new Calculator(),
      this.createTranslationTool(),
      this.createCurrencyConverterTool()
    ];
    
    this.memory = new BufferMemory({
      returnMessages: true,
      memoryKey: "chat_history"
    });
    
    this.executor = null;
  }

  createTranslationTool() {
    return new DynamicTool({
      name: "translator",
      description: "将文本翻译成指定语言，输入格式：文本|目标语言",
      func: async (input) => {
        const [text, targetLang] = input.split("|");
        // 这里简化处理，实际应用中应该调用翻译API
        const translations = {
          "你好|english": "Hello",
          "谢谢|english": "Thank you",
          "再见|english": "Goodbye"
        };
        
        const key = `${text}|${targetLang}`.toLowerCase();
        return translations[key] || `翻译服务暂不可用`;
      },
    });
  }

  createCurrencyConverterTool() {
    return new DynamicTool({
      name: "currency_converter",
      description: "货币转换工具，输入格式：金额|源货币|目标货币，例如：100|USD|CNY",
      func: async (input) => {
        const [amount, from, to] = input.split("|");
        // 模拟汇率（实际应该调用汇率API）
        const rates = {
          "USD_CNY": 7.2,
          "EUR_CNY": 7.8,
          "CNY_USD": 0.14
        };
        
        const rate = rates[`${from}_${to}`];
        if (rate) {
          const result = parseFloat(amount) * rate;
          return `${amount} ${from} = ${result.toFixed(2)} ${to}`;
        }
        return `无法转换 ${from} 到 ${to}`;
      },
    });
  }

  async initialize() {
    try {
      this.executor = await initializeAgentExecutorWithOptions(
        this.tools,
        this.llm,
        {
          agentType: "chat-conversational-react-description",
          verbose: true,
          memory: this.memory
        }
      );
      console.log("高级Agent初始化成功!");
    } catch (error) {
      console.error("Agent初始化失败:", error);
    }
  }

  async chat(input) {
    if (!this.executor) {
      await this.initialize();
    }

    try {
      console.log(`\n👤 用户: ${input}`);
      const result = await this.executor.invoke({ input });
      console.log(`\n🤖 Agent: ${result.output}`);
      return result;
    } catch (error) {
      console.error("对话出错:", error);
      return { output: "抱歉，我遇到了一些问题，请稍后再试。" };
    }
  }
}

// 使用带记忆的agent
async function testAdvancedAgent() {
  const agent = new AdvancedAgent();
  await agent.initialize();

  const conversation = [
    "你好！",
    "请帮我计算 45 乘以 67 等于多少？",
    "把100美元换成人民币",
    "谢谢你的帮助！"
  ];

  for (const message of conversation) {
    await agent.chat(message);
    console.log("\n" + "-".repeat(40) + "\n");
    await new Promise(resolve => setTimeout(resolve, 1500));
  }
}

testAdvancedAgent().catch(console.error);