import { BaseTool } from './BaseTool.js';

export class MCPTool extends BaseTool {
  constructor(mcpClient) {
    super('mcp_tool', '通过MCP协议调用外部工具和服务');
    this.mcpClient = mcpClient;
    this.availableTools = [];
  }

  async initialize() {
    if (await this.mcpClient.connect()) {
      this.availableTools = this.mcpClient.availableTools;
      console.log('🛠️ MCP工具初始化完成');
    } else {
      console.warn('⚠️ MCP工具初始化失败，将无法使用MCP功能');
    }
  }

  async execute(input) {
    try {
      // 解析输入格式: tool_name|param1=value1|param2=value2
      const parts = input.split('|');
      const toolName = parts[0].trim();
      const parameters = {};

      for (let i = 1; i < parts.length; i++) {
        const [key, value] = parts[i].split('=');
        if (key && value) {
          parameters[key.trim()] = value.trim();
        }
      }

      if (!this.mcpClient.hasTool(toolName)) {
        return `错误: MCP工具 "${toolName}" 不可用。可用工具: ${this.availableTools.map(t => t.name).join(', ')}`;
      }

      const result = await this.mcpClient.callTool(toolName, parameters);
      return result;

    } catch (error) {
      return `MCP工具执行错误: ${error.message}`;
    }
  }

  // 获取所有可用的MCP工具描述
  getMCPToolsDescription() {
    return this.availableTools.map(tool => 
      `${tool.name}: ${tool.description} (参数: ${JSON.stringify(tool.parameters)})`
    ).join('\n');
  }
}