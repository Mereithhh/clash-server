import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';

@Controller('/api')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('/login')
  async login(@Body() body: { username?: string; password?: string }) {
    const result = this.authService.login(
      body?.username || '',
      body?.password || '',
    );
    if (result.ok) {
      return {
        data: result.token,
        status: 'success',
      };
    }
    return {
      data: 'wrong username or password',
      status: 'fail',
    };
  }

  @UseGuards(AuthGuard)
  @Get('/auth/me')
  async me(@Req() req: { user?: { username: string } }) {
    return {
      data: { username: req.user?.username || 'admin' },
      status: 'success',
    };
  }
}
