export class BaseAgent {
  constructor(llm, tools = []) {
    this.llm = llm;
    this.tools = new Map();
    tools.forEach(tool => {
      this.tools.set(tool.name, tool);
    });
  }

  async process(input) {
    throw new Error('process method must be implemented by subclass');
  }

  getAvailableTools() {
    return Array.from(this.tools.values()).map(tool => ({
      name: tool.name,
      description: tool.description
    }));
  }
}