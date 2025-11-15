import { ChatOpenAI } from "@langchain/openai";
import { initializeAgentExecutorWithOptions } from "langchain/agents";
import { SerpAPI } from "@langchain/community/tools/serpapi";
import { Calculator } from "langchain/tools/calculator";
import * as dotenv from "dotenv";

dotenv.config();

// 自定义工具示例
import { DynamicTool } from "@langchain/core/tools";

// 创建一个获取当前时间的自定义工具
const timeTool = new DynamicTool({
  name: "get_current_time",
  description: "获取当前时间，当用户询问时间时使用",
  func: async () => {
    return new Date().toLocaleString("zh-CN", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  },
});

// 创建一个天气查询工具（模拟）
const weatherTool = new DynamicTool({
  name: "get_weather",
  description: "获取指定城市的天气信息，输入格式：城市名",
  func: async (input) => {
    // 这里模拟天气数据，实际应用中你可以调用天气API
    const cities = {
      "北京": "晴，25°C",
      "上海": "多云，23°C", 
      "深圳": "阵雨，28°C",
      "杭州": "晴，24°C"
    };
    
    const city = input.trim();
    return cities[city] || `抱歉，找不到城市 ${city} 的天气信息`;
  },
});

class SimpleAgent {
  constructor() {
    this.llm = new ChatOpenAI({
      temperature: 0,
      modelName: "gpt-3.5-turbo"
    });
    
    this.tools = [
      new Calculator(),
      timeTool,
      weatherTool
    ];
    
    this.executor = null;
  }

  async initialize() {
    try {
      this.executor = await initializeAgentExecutorWithOptions(
        this.tools,
        this.llm,
        {
          agentType: "zero-shot-react-description",
          verbose: true, // 设置为true可以看到agent的思考过程
        }
      );
      console.log("Agent初始化成功!");
    } catch (error) {
      console.error("Agent初始化失败:", error);
    }
  }

  async run(input) {
    if (!this.executor) {
      await this.initialize();
    }

    try {
      console.log(`\n🤔 用户问题: ${input}`);
      const result = await this.executor.invoke({ input });
      console.log(`\n🤖 Agent回答: ${result.output}`);
      return result;
    } catch (error) {
      console.error("执行出错:", error);
      return { output: "抱歉，我遇到了一些问题，请稍后再试。" };
    }
  }
}

// 使用示例
async function main() {
  const agent = new SimpleAgent();
  await agent.initialize();

  // 测试不同的问题
  const questions = [
    "北京现在的天气怎么样？",
    "计算一下 125 乘以 38 等于多少？",
    "现在是什么时间？",
    "深圳的天气如何？然后告诉我 456 除以 12 等于多少？"
  ];

  for (const question of questions) {
    await agent.run(question);
    console.log("\n" + "=".repeat(50) + "\n");
    
    // 添加延迟避免API限制
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

// 运行主函数
main().catch(console.error);

export default SimpleAgent;