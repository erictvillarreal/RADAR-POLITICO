import { Controller, Post, Query, UseGuards } from '@nestjs/common';
import { SecretGuard } from '../secret.guard';
import { AlertsService } from './alerts.service';
import { ScraperService } from '../scraper/scraper.service';

@UseGuards(SecretGuard)
@Controller('alertas')
export class AlertsController {
  constructor(
    private readonly alertsService: AlertsService,
    private readonly scraperService: ScraperService,
  ) {}

  @Post('monitorear')
  async monitorear(@Query('q') query: string = 'politica mexico') {
    const noticias = (await this.scraperService.scrapearGoogleNews(query)) ?? [];
    await this.alertsService.enviarResumen(noticias, query);
    return { ok: true, enviadas: noticias.length, query };
  }

  // POST /alertas/disparar vive ahora en MonitorController.
}
