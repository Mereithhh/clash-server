import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const token = this.authService.extractTokenFromRequest(request);
    const verified = this.authService.verifyAuthToken(token);
    if (!verified) {
      throw new UnauthorizedException('Invalid or expired token');
    }
    request.user = verified;
    return true;
  }
}
