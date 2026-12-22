import { SessionRemindersService } from './session-reminders.service';

describe('SessionRemindersService', () => {
  const now = new Date('2026-12-22T10:00:00Z');
  const session = {
    id: 's1',
    topic: 'Guitar basics',
    scheduledAt: new Date('2026-12-22T10:45:00Z'),
    match: {
      userA: { name: 'Ana', email: 'ana@example.test' },
      userB: { name: 'Ben', email: 'ben@example.test' },
    },
  };

  const setup = (claimed: number) => {
    const prisma = {
      session: {
        findMany: jest.fn().mockResolvedValue([session]),
        updateMany: jest.fn().mockResolvedValue({ count: claimed }),
      },
    };
    const mail = {
      send: jest.fn<Promise<void>, [string, string, string]>(),
    };
    const service = new SessionRemindersService(prisma as never, mail as never);
    return { prisma, mail, service };
  };

  it('emails both people once it claims the session', async () => {
    const { prisma, mail, service } = setup(1);
    await service.sendDue(now);

    expect(prisma.session.updateMany).toHaveBeenCalledWith({
      where: { id: 's1', reminderSentAt: null },
      data: { reminderSentAt: now },
    });
    expect(mail.send).toHaveBeenCalledTimes(2);
    expect(mail.send.mock.calls.map((c) => c[0])).toEqual([
      'ana@example.test',
      'ben@example.test',
    ]);
    expect(mail.send.mock.calls[0][1]).toBe(
      'Starting in 45 minutes: Guitar basics',
    );
  });

  it('sends nothing when another instance already claimed it', async () => {
    const { mail, service } = setup(0);
    await service.sendDue(now);
    expect(mail.send).not.toHaveBeenCalled();
  });
});
