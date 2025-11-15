import { BaseTool } from './BaseTool.js';

export class Time extends BaseTool {
  constructor() {
    super('time', '获取当前时间');
  }

  async execute(input) {
    console.log('⏰ 获取当前时间');
    const now = new Date();
    return now.toLocaleString('zh-CN', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'long'
    });
  }
}