import { BaseTool } from './BaseTool.js';

export class Calculator extends BaseTool {
  constructor() {
    super('calculator', '执行数学计算，支持加减乘除');
  }

  async execute(input) {
    console.log(`🧮 执行计算: ${input}`);
    
    try {
      // 提取数学表达式
      const expression = this.extractMathExpression(input);
      if (!expression) {
        return '无法识别数学表达式';
      }

      // 安全评估表达式
      const result = this.safeEval(expression);
      return `${expression} = ${result}`;
    } catch (error) {
      return `计算错误: ${error.message}`;
    }
  }

  extractMathExpression(input) {
    // 简单的数学表达式提取
    const mathRegex = /([\d\.]+\s*[\+\-\*\/]\s*[\d\.]+)/g;
    const matches = input.match(mathRegex);
    return matches ? matches[0] : input.replace(/[^\d\+\-\*\/\.]/g, '');
  }

  safeEval(expression) {
    // 简单的安全计算，避免使用eval
    const tokens = expression.split(/([\+\-\*\/])/).map(token => token.trim());
    
    let result = parseFloat(tokens[0]);
    
    for (let i = 1; i < tokens.length; i += 2) {
      const operator = tokens[i];
      const nextNumber = parseFloat(tokens[i + 1]);
      
      switch (operator) {
        case '+':
          result += nextNumber;
          break;
        case '-':
          result -= nextNumber;
          break;
        case '*':
          result *= nextNumber;
          break;
        case '/':
          if (nextNumber === 0) throw new Error('除数不能为零');
          result /= nextNumber;
          break;
        default:
          throw new Error(`不支持的运算符: ${operator}`);
      }
    }
    
    return result;
  }
}