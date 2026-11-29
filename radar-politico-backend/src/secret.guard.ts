import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';

/**
 * Exige el header `x-radar-secret` igual a DISPARAR_SECRET.
 * Si la variable no existe, rechaza todo (falla cerrado).
 */
@Injectable()
export class SecretGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env.DISPARAR_SECRET;
    if (!expected) {
      throw new UnauthorizedException('DISPARAR_SECRET no configurado');
    }

    const req = context
      .switchToHttp()
      .getRequest<{ headers: Record<string, string | string[] | undefined> }>();
    const provided = req.headers['x-radar-secret'];

    if (typeof provided !== 'string') {
      throw new UnauthorizedException();
    }

    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException();
    }

    return true;
  }
}
