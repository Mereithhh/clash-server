import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest();
    return this.validateRequest(request);
  }
  validateRequest(req) {
    const token = req.headers.token;
    if (token == "52CJPHpiC9BkRWLyCuzuJkS&nQyUC*e5e#Wsw9gBHo3SE5NTo!NpHFa68TRr3RPwQ*Tc#F7yDH2C@g8xf9criQ8ykBtMKGfX#v5$bgc4H7txeJSfUReha8M3QfwJZHgv") {
      return true;
    } else {
      return false;
    }
  }
}
