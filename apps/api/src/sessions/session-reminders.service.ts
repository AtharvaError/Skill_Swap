import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';

const CHECK_EVERY_MS = 5 * 60 * 1000;
const REMIND_BEFORE_MS = 60 * 60 * 1000;

const frontendBase = () =>
  (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');

/**
 * Emails both people about an hour before each session. Runs in the API
 * process every five minutes. Each session is claimed with a conditional
 * update, so a reminder goes out once even with several API instances.
 */
@Injectable()
export class SessionRemindersService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(SessionRemindersService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    private prisma: PrismaService,
    private mail: MailService,
  ) {}

  onApplicationBootstrap() {
    if (process.env.NODE_ENV === 'test') return;
    this.timer = setInterval(() => void this.sendDue(), CHECK_EVERY_MS);
    this.timer.unref();
    void this.sendDue();
  }

  onApplicationShutdown() {
    clearInterval(this.timer);
  }

  async sendDue(now = new Date()) {
    try {
      const due = await this.prisma.session.findMany({
        where: {
          status: 'SCHEDULED',
          reminderSentAt: null,
          scheduledAt: {
            gt: now,
            lte: new Date(now.getTime() + REMIND_BEFORE_MS),
          },
        },
        select: {
          id: true,
          topic: true,
          scheduledAt: true,
          match: {
            select: {
              userA: { select: { name: true, email: true } },
              userB: { select: { name: true, email: true } },
            },
          },
        },
        take: 100,
      });

      for (const session of due) {
        const { count } = await this.prisma.session.updateMany({
          where: { id: session.id, reminderSentAt: null },
          data: { reminderSentAt: now },
        });
        if (count !== 1) continue;

        // Minutes rather than a clock time: we don't know each person's time zone.
        const minutes = Math.max(
          1,
          Math.round((session.scheduledAt.getTime() - now.getTime()) / 60000),
        );
        const title = session.topic ?? 'your SkillSwap session';
        const { userA, userB } = session.match;
        for (const [me, partner] of [
          [userA, userB],
          [userB, userA],
        ]) {
          await this.mail.send(
            me.email,
            `Starting in ${minutes} minutes: ${title}`,
            `Hi ${me.name},\n\n` +
              `${title} with ${partner.name} starts in about ${minutes} minutes.\n\n` +
              `Join the video call from here when it starts:\n${frontendBase()}/sessions/${session.id}\n\n` +
              `Can't make it? Open the session to reschedule or cancel it, so ${partner.name} knows.`,
          );
        }
      }
    } catch (error) {
      this.logger.error(
        `Session reminders failed: ${(error as Error).message}`,
      );
    }
  }
}
