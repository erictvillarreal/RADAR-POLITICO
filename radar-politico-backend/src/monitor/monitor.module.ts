import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { MonitorService } from './monitor.service';
import { MonitorController } from './monitor.controller';
import { ScraperModule } from '../scraper/scraper.module';
import { AlertsModule } from '../alerts/alerts.module';

@Module({
  imports: [ScheduleModule.forRoot(), ScraperModule, AlertsModule],
  controllers: [MonitorController],
  providers: [MonitorService],
})
export class MonitorModule {}
