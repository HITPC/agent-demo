export class BaseTool {
  constructor(name, description) {
    this.name = name;
    this.description = description;
  }

  async execute(input) {
    throw new Error('execute method must be implemented by subclass');
  }
}