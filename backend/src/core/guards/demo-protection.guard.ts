import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

@Injectable()
export class DemoProtectionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const isDemo =
      process.env['IS_DEMO_MODE'] === 'true' ||
      process.env['DEMO_MODE'] === 'true';

    if (!isDemo) return true;

    const req = context.switchToHttp().getRequest<{
      method: string;
      url: string;
    }>();
    const method = req.method;
    const path = req.url.toLowerCase();

    // 1. Bloquear toda eliminación física o lógica en modo Demo
    if (method === 'DELETE') {
      throw new ForbiddenException(
        'La eliminación de registros está deshabilitada en la versión Demo.',
      );
    }

    // 2. Bloquear creación, edición o cambio de estado de usuarios y perfiles
    if (
      (method === 'POST' || method === 'PUT' || method === 'PATCH') &&
      (path.includes('/users') || path.includes('/profiles'))
    ) {
      throw new ForbiddenException(
        'La gestión de usuarios y perfiles está deshabilitada en la versión Demo.',
      );
    }

    // 3. Evitar que cambien las contraseñas de las cuentas públicas de Demo
    if (method === 'POST' && path.includes('/auth/reset-password')) {
      throw new ForbiddenException(
        'El restablecimiento de contraseñas está deshabilitado en la versión Demo.',
      );
    }

    return true;
  }
}
