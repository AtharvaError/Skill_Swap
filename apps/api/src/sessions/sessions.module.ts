import { Module } from '@nestjs/common';
import { DailyModule } from '../daily/daily.module';
import { CalendarModule } from '../calendar/calendar.module';
import { SessionsController } from './sessions.controller';
import { SessionsService } from './sessions.service';
import { SessionRemindersService } from './session-reminders.service';
import { MailService } from '../mail/mail.service';

@Module({
  imports: [DailyModule, CalendarModule],
  controllers: [SessionsController],
  providers: [SessionsService, SessionRemindersService, MailService],
  exports: [SessionsService],
})
export class SessionsModule {}
