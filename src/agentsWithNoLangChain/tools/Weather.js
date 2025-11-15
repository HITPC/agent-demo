import { BaseTool } from './BaseTool.js';

export class Weather extends BaseTool {
  constructor() {
    super('weather', '查询城市天气信息');
  }

  async execute(input) {
    const city = input || '北京';
    console.log(`🌤️ 查询天气: ${city}`);
    
    // 模拟天气数据
    const weatherData = {
      '北京': { temp: '25°C', condition: '晴', humidity: '40%' },
      '上海': { temp: '23°C', condition: '多云', humidity: '65%' },
      '广州': { temp: '28°C', condition: '阵雨', humidity: '75%' },
      '深圳': { temp: '27°C', condition: '阴', humidity: '70%' },
      '杭州': { temp: '24°C', condition: '晴', humidity: '55%' },
      '成都': { temp: '22°C', condition: '雾', humidity: '80%' }
    };

    const data = weatherData[city];
    if (data) {
      return `${city}天气: ${data.condition}, 温度${data.temp}, 湿度${data.humidity}`;
    } else {
      return `找不到城市 ${city} 的天气信息`;
    }
  }
}