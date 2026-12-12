import { Injectable } from '@nestjs/common';
import { getAppConfig } from 'src/common/config.util';
import { safeEqual, signToken, verifyToken } from 'src/common/crypto.util';

const AUTH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

@Injectable()
export class AuthService {
  login(username: string, password: string): { ok: boolean; token?: string } {
    const cfg = getAppConfig();
    const userOk = cfg.adminUsernames.some((u) => safeEqual(u, String(username || '')));
    const passOk = safeEqual(cfg.adminPassword, String(password || ''));
    if (!userOk || !passOk) {
      return { ok: false };
    }
    const token = signToken(
      {
        sub: username,
        purpose: 'auth',
        exp: Date.now() + AUTH_TTL_MS,
      },
      cfg.jwtSecret,
    );
    return { ok: true, token };
  }

  verifyAuthToken(token: string | undefined): { username: string } | null {
    if (!token) return null;
    const cfg = getAppConfig();
    const payload = verifyToken(token, cfg.jwtSecret, 'auth');
    if (!payload) return null;
    return { username: payload.sub };
  }

  extractTokenFromRequest(req: {
    headers?: Record<string, string | string[] | undefined>;
    query?: Record<string, string | undefined>;
  }): string | undefined {
    const rawHeader = req.headers?.token;
    if (typeof rawHeader === 'string' && rawHeader.trim()) {
      return rawHeader.trim();
    }
    const authHeader = req.headers?.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      return authHeader.slice(7).trim();
    }
    // EventSource (SSE) cannot set custom headers in browsers, so accept ?token=
    if (typeof req.query?.token === 'string' && req.query.token.trim()) {
      return req.query.token.trim();
    }
    return undefined;
  }
}
