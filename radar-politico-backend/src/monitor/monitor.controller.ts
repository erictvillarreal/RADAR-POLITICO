import { Controller, Post, UseGuards } from '@nestjs/common';
import { SecretGuard } from '../secret.guard';
import { MonitorService } from './monitor.service';

@UseGuards(SecretGuard)
@Controller('alertas')
export class MonitorController {
  constructor(private readonly monitorService: MonitorService) {}

  /**
   * Dispara el mismo ciclo que el cron (misma búsqueda y mismo registro en
   * Redis, así que no reenvía notas ya mandadas). Responde de inmediato y
   * el trabajo sigue en background para evitar timeouts de Railway.
   */
  @Post('disparar')
  disparar() {
    void this.monitorService.monitorear('manual');
    return { ok: true, status: 'started', message: 'Monitoreo iniciado en background' };
  }
}
