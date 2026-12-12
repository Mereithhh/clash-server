import { Controller, Get } from '@nestjs/common';

@Controller('/api')
export class AppController {
  @Get('/health')
  getHealth() {
    return {
      status: 'ok',
      version: '2.0.0',
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }
}
