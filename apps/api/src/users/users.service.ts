import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CalendarService } from '../calendar/calendar.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { userSummarySelect } from './user-summary';
import { isAdminEmail } from '../admin/admin.guard';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private calendarService: CalendarService,
  ) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        bio: true,
        college: true,
        avatarUrl: true,
        availability: true,
        credits: true,
        googleRefreshToken: true,
        emailVerifiedAt: true,
        publicProfile: true,
        ratingAvg: true,
        createdAt: true,
        badges: {
          orderBy: { earnedAt: 'desc' },
          select: {
            earnedAt: true,
            badge: { select: { id: true, name: true, criteria: true } },
          },
        },
        _count: { select: { reviewsGotten: true } },
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const { googleRefreshToken, emailVerifiedAt, _count, ...rest } = user;
    return {
      ...rest,
      emailVerified: Boolean(emailVerifiedAt),
      reviewCount: _count.reviewsGotten,
      hasGoogleCalendar: Boolean(googleRefreshToken),
      googleCalendarAvailable: this.calendarService.isConfigured(),
      isAdmin: isAdminEmail(user.email),
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: dto.name,
        bio: dto.bio,
        college: dto.college,
        avatarUrl: dto.avatarUrl,
        availability: dto.availability,
        publicProfile: dto.publicProfile,
      },
    });
    return this.getMe(userId);
  }

  /**
   * The page search engines see at /u/<id>: only for members who opted in,
   * and only what they'd show any visitor. No contact details.
   */
  async getIndexableProfile(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, publicProfile: true, suspendedAt: null },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        bio: true,
        college: true,
        ratingAvg: true,
        createdAt: true,
        offeredSkills: {
          orderBy: { skill: { name: 'asc' } },
          select: { proficiency: true, skill: { select: { name: true } } },
        },
        wantedSkills: {
          orderBy: { skill: { name: 'asc' } },
          select: { skill: { select: { name: true } } },
        },
        _count: { select: { reviewsGotten: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    const { offeredSkills, wantedSkills, _count, ...rest } = user;
    return {
      ...rest,
      reviewCount: _count.reviewsGotten,
      teaches: offeredSkills.map((o) => ({
        name: o.skill.name,
        proficiency: o.proficiency,
      })),
      learns: wantedSkills.map((w) => w.skill.name),
    };
  }

  /** Ids of opted-in profiles, for the sitemap. */
  listIndexableProfiles() {
    return this.prisma.user.findMany({
      where: { publicProfile: true, suspendedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 5000,
      select: { id: true, createdAt: true },
    });
  }

  /**
   * A copy of the data SkillSwap holds about this user, for download.
   * Secrets (password and token hashes, Google tokens) are left out.
   */
  async exportData(userId: string) {
    const name = { select: { name: true } };
    const participant = {
      match: { OR: [{ userAId: userId }, { userBId: userId }] },
    };
    const [account, connections, sessions] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          name: true,
          bio: true,
          college: true,
          avatarUrl: true,
          availability: true,
          credits: true,
          ratingAvg: true,
          emailVerifiedAt: true,
          createdAt: true,
          offeredSkills: {
            select: { proficiency: true, skill: { select: { name: true } } },
          },
          wantedSkills: { select: { skill: { select: { name: true } } } },
          badges: { select: { earnedAt: true, badge: name } },
          creditHistory: {
            orderBy: { createdAt: 'asc' },
            select: {
              amount: true,
              type: true,
              description: true,
              createdAt: true,
            },
          },
          redemptions: {
            select: {
              title: true,
              cost: true,
              status: true,
              note: true,
              createdAt: true,
            },
          },
          reviewsGiven: {
            select: {
              rating: true,
              comment: true,
              createdAt: true,
              reviewee: name,
            },
          },
          reviewsGotten: {
            select: {
              rating: true,
              comment: true,
              createdAt: true,
              reviewer: name,
            },
          },
          messages: {
            orderBy: { createdAt: 'asc' },
            select: { matchId: true, content: true, createdAt: true },
          },
          blocksMade: { select: { createdAt: true, blocked: name } },
          skillPosts: {
            select: {
              note: true,
              createdAt: true,
              closedAt: true,
              skill: { select: { name: true } },
            },
          },
          problemReports: {
            select: { message: true, page: true, createdAt: true },
          },
          reportsMade: {
            select: {
              reason: true,
              details: true,
              status: true,
              createdAt: true,
              reported: name,
            },
          },
        },
      }),
      this.prisma.match.findMany({
        where: { OR: [{ userAId: userId }, { userBId: userId }] },
        select: {
          id: true,
          status: true,
          createdAt: true,
          userA: name,
          userB: name,
        },
      }),
      this.prisma.session.findMany({
        where: participant,
        orderBy: { scheduledAt: 'asc' },
        select: {
          topic: true,
          notes: true,
          scheduledAt: true,
          durationMinutes: true,
          status: true,
          creditCost: true,
          createdAt: true,
        },
      }),
    ]);
    return { exportedAt: new Date(), account, connections, sessions };
  }

  /**
   * What needs the user's attention, built from existing records (there is
   * no notifications table). Items marked action need the user to do
   * something; the nav badge counts those.
   */
  async getNotifications(userId: string) {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    const mine = { OR: [{ userAId: userId }, { userBId: userId }] };
    const name = { select: { id: true, name: true } };

    const [incoming, accepted, sessions, redemptions, messages] =
      await Promise.all([
        this.prisma.match.findMany({
          where: { userBId: userId, status: 'PENDING' },
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: { id: true, createdAt: true, userA: name },
        }),
        this.prisma.match.findMany({
          where: {
            userAId: userId,
            status: 'ACCEPTED',
            updatedAt: { gte: new Date(now - 7 * day) },
          },
          take: 20,
          select: { id: true, updatedAt: true, userB: name },
        }),
        this.prisma.session.findMany({
          where: {
            match: mine,
            OR: [
              {
                status: 'SCHEDULED',
                scheduledAt: { lte: new Date(now + day) },
              },
              {
                status: 'COMPLETED',
                scheduledAt: { gte: new Date(now - 14 * day) },
                reviews: { none: { reviewerId: userId } },
              },
            ],
          },
          take: 30,
          select: {
            id: true,
            topic: true,
            status: true,
            scheduledAt: true,
            durationMinutes: true,
            teacherId: true,
            match: { select: { userA: name, userB: name } },
          },
        }),
        this.prisma.redemption.findMany({
          where: {
            userId,
            status: { not: 'PENDING' },
            updatedAt: { gte: new Date(now - 14 * day) },
          },
          select: { id: true, title: true, status: true, updatedAt: true },
        }),
        this.prisma.message.findMany({
          where: {
            match: { ...mine, status: 'ACCEPTED' },
            senderId: { not: userId },
            createdAt: { gte: new Date(now - 3 * day) },
          },
          distinct: ['matchId'],
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: { matchId: true, createdAt: true, sender: name },
        }),
      ]);

    type Item = {
      id: string;
      text: string;
      href: string;
      at: Date;
      action: boolean;
    };
    const items: Item[] = [
      ...incoming.map((m) => ({
        id: `request:${m.id}`,
        text: `${m.userA.name} wants to connect`,
        href: '/matches?tab=requests',
        at: m.createdAt,
        action: true,
      })),
      ...accepted.map((m) => ({
        id: `accepted:${m.id}`,
        text: `${m.userB.name} accepted your request. Say hello.`,
        href: `/chat/${m.id}`,
        at: m.updatedAt,
        action: false,
      })),
      ...messages.map((m) => ({
        id: `message:${m.matchId}`,
        text: `New message from ${m.sender.name}`,
        href: `/chat/${m.matchId}`,
        at: m.createdAt,
        action: false,
      })),
      ...redemptions.map((r) => ({
        id: `reward:${r.id}`,
        text:
          r.status === 'FULFILLED'
            ? `Your ${r.title} reward is ready`
            : `Your ${r.title} reward request was declined and refunded`,
        href: '/rewards',
        at: r.updatedAt,
        action: false,
      })),
    ];

    for (const s of sessions) {
      const partner =
        s.match.userA.id === userId ? s.match.userB : s.match.userA;
      const title = s.topic ?? 'Your session';
      const end = s.scheduledAt.getTime() + s.durationMinutes * 60000;
      const base = { href: `/sessions/${s.id}`, at: s.scheduledAt };
      if (s.status === 'COMPLETED') {
        items.push({
          ...base,
          id: `review:${s.id}`,
          text: `Review ${partner.name} for ${title}`,
          action: true,
        });
      } else if (end > now) {
        items.push({
          ...base,
          id: `soon:${s.id}`,
          text: `${title} with ${partner.name} starts soon`,
          action: false,
        });
      } else if (s.teacherId !== userId) {
        // The learner (or either person in a swap) confirms it happened.
        items.push({
          ...base,
          id: `confirm:${s.id}`,
          text: `Did ${title} with ${partner.name} happen? Mark it complete.`,
          action: true,
        });
      }
    }

    return items.sort((a, b) => b.at.getTime() - a.at.getTime());
  }

  /** Everything the dashboard needs in one round trip. */
  async getOverview(userId: string) {
    const involvesMe = { OR: [{ userAId: userId }, { userBId: userId }] };
    const now = new Date();

    const [
      connections,
      incomingRequests,
      completedSessions,
      upcomingSessions,
      offeredSkills,
      wantedSkills,
      me,
    ] = await Promise.all([
      this.prisma.match.count({
        where: { ...involvesMe, status: 'ACCEPTED' },
      }),
      this.prisma.match.findMany({
        where: { userBId: userId, status: 'PENDING' },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          createdAt: true,
          userA: { select: userSummarySelect },
        },
      }),
      this.prisma.session.count({
        where: { status: 'COMPLETED', match: involvesMe },
      }),
      this.prisma.session.findMany({
        where: {
          status: 'SCHEDULED',
          scheduledAt: { gte: new Date(now.getTime() - 4 * 60 * 60 * 1000) },
          match: involvesMe,
        },
        orderBy: { scheduledAt: 'asc' },
        take: 3,
        select: {
          id: true,
          topic: true,
          scheduledAt: true,
          durationMinutes: true,
          match: {
            select: {
              userA: { select: userSummarySelect },
              userB: { select: userSummarySelect },
            },
          },
        },
      }),
      this.prisma.offeredSkill.count({ where: { userId } }),
      this.prisma.wantedSkill.count({ where: { userId } }),
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          bio: true,
          avatarUrl: true,
          availability: true,
          credits: true,
          ratingAvg: true,
          _count: {
            select: { reviewsGotten: true, badges: true, referrals: true },
          },
        },
      }),
    ]);

    if (!me) throw new NotFoundException('User not found');

    const pendingRequestCount = await this.prisma.match.count({
      where: { userBId: userId, status: 'PENDING' },
    });

    return {
      stats: {
        connections,
        pendingRequests: pendingRequestCount,
        completedSessions,
        badges: me._count.badges,
        credits: me.credits,
        reviewCount: me._count.reviewsGotten,
        ratingAvg: me.ratingAvg ?? 0,
        invitesJoined: me._count.referrals,
      },
      profile: {
        hasBio: Boolean(me.bio),
        hasPhoto: Boolean(me.avatarUrl),
        offeredSkills,
        wantedSkills,
        availabilitySlots: me.availability.length,
      },
      incomingRequests: incomingRequests.map((request) => ({
        matchId: request.id,
        createdAt: request.createdAt,
        user: request.userA,
      })),
      upcomingSessions: upcomingSessions.map((session) => ({
        id: session.id,
        topic: session.topic,
        scheduledAt: session.scheduledAt,
        durationMinutes: session.durationMinutes,
        partner:
          session.match.userA.id === userId
            ? session.match.userB
            : session.match.userA,
      })),
    };
  }

  /** Another user's public profile, plus how the viewer is connected to them. */
  async getPublicProfile(viewerId: string, userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...userSummarySelect,
        bio: true,
        availability: true,
        suspendedAt: true,
        createdAt: true,
        offeredSkills: {
          orderBy: { skill: { name: 'asc' } },
          select: {
            proficiency: true,
            skill: { select: { id: true, name: true, category: true } },
          },
        },
        wantedSkills: {
          orderBy: { skill: { name: 'asc' } },
          select: {
            skill: { select: { id: true, name: true, category: true } },
          },
        },
        badges: {
          orderBy: { earnedAt: 'desc' },
          select: {
            earnedAt: true,
            badge: { select: { id: true, name: true, criteria: true } },
          },
        },
        reviewsGotten: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            rating: true,
            comment: true,
            createdAt: true,
            reviewer: { select: { id: true, name: true, avatarUrl: true } },
          },
        },
        _count: { select: { reviewsGotten: true } },
      },
    });

    const isMe = viewerId === userId;
    const blocks = isMe
      ? []
      : await this.prisma.block.findMany({
          where: {
            OR: [
              { blockerId: viewerId, blockedId: userId },
              { blockerId: userId, blockedId: viewerId },
            ],
          },
          select: { blockerId: true },
        });

    if (!user) throw new NotFoundException('User not found');
    const {
      offeredSkills,
      wantedSkills,
      reviewsGotten,
      _count,
      suspendedAt,
      ...rest
    } = user;

    // Someone who blocked you, or a suspended account, looks like nobody.
    if (!isMe && (suspendedAt || blocks.some((b) => b.blockerId === userId))) {
      throw new NotFoundException('User not found');
    }

    const [completedSessions, match, endorsements, canEndorse] =
      await Promise.all([
        this.prisma.session.count({
          where: {
            status: 'COMPLETED',
            match: { OR: [{ userAId: userId }, { userBId: userId }] },
          },
        }),
        viewerId === userId
          ? null
          : this.prisma.match.findFirst({
              where: {
                OR: [
                  { userAId: viewerId, userBId: userId },
                  { userAId: userId, userBId: viewerId },
                ],
              },
              select: { id: true, status: true, userAId: true },
            }),
        this.prisma.endorsement.findMany({
          where: { endorseeId: userId },
          select: { skillId: true, endorserId: true },
        }),
        isMe ? false : this.haveCompletedSession(viewerId, userId),
      ]);

    return {
      ...rest,
      isMe,
      blockedByMe: blocks.some((b) => b.blockerId === viewerId),
      reviewCount: _count.reviewsGotten,
      completedSessions,
      // Only people who completed a session with this user can endorse them.
      canEndorse,
      offeredSkills: offeredSkills.map((item) => ({
        skillId: item.skill.id,
        name: item.skill.name,
        category: item.skill.category,
        proficiency: item.proficiency,
        endorsements: endorsements.filter((e) => e.skillId === item.skill.id)
          .length,
        endorsedByMe: endorsements.some(
          (e) => e.skillId === item.skill.id && e.endorserId === viewerId,
        ),
      })),
      wantedSkills: wantedSkills.map((item) => ({
        skillId: item.skill.id,
        name: item.skill.name,
        category: item.skill.category,
      })),
      reviews: reviewsGotten,
      connection:
        match && match.status !== 'REJECTED'
          ? {
              matchId: match.id,
              status: match.status,
              direction:
                match.userAId === viewerId
                  ? ('outgoing' as const)
                  : ('incoming' as const),
            }
          : null,
    };
  }

  private async haveCompletedSession(a: string, b: string) {
    const count = await this.prisma.session.count({
      where: {
        status: 'COMPLETED',
        match: {
          OR: [
            { userAId: a, userBId: b },
            { userAId: b, userBId: a },
          ],
        },
      },
    });
    return count > 0;
  }

  /** Endorses one of the skills another member offers. Idempotent. */
  async endorse(viewerId: string, userId: string, skillId: string) {
    if (viewerId === userId) {
      throw new BadRequestException("You can't endorse yourself");
    }
    if (!(await this.haveCompletedSession(viewerId, userId))) {
      throw new ForbiddenException(
        'You can endorse someone after you complete a session together',
      );
    }
    const offers = await this.prisma.offeredSkill.count({
      where: { userId, skillId },
    });
    if (!offers) throw new NotFoundException('They don’t offer that skill');
    await this.prisma.endorsement.upsert({
      where: {
        endorserId_endorseeId_skillId: {
          endorserId: viewerId,
          endorseeId: userId,
          skillId,
        },
      },
      update: {},
      create: { endorserId: viewerId, endorseeId: userId, skillId },
    });
  }

  async unendorse(viewerId: string, userId: string, skillId: string) {
    await this.prisma.endorsement.deleteMany({
      where: { endorserId: viewerId, endorseeId: userId, skillId },
    });
  }

  async getLeaderboard() {
    const users = await this.prisma.user.findMany({
      where: { suspendedAt: null },
      select: {
        ...userSummarySelect,
        _count: { select: { badges: true, reviewsGotten: true } },
        matchesAsA: {
          select: {
            _count: {
              select: { sessions: { where: { status: 'COMPLETED' } } },
            },
          },
        },
        matchesAsB: {
          select: {
            _count: {
              select: { sessions: { where: { status: 'COMPLETED' } } },
            },
          },
        },
      },
    });

    const ranked = users.map(({ _count, matchesAsA, matchesAsB, ...user }) => ({
      ...user,
      ratingAvg: user.ratingAvg ?? 0,
      badgeCount: _count.badges,
      reviewCount: _count.reviewsGotten,
      completedSessions: [...matchesAsA, ...matchesAsB].reduce(
        (total, match) => total + match._count.sessions,
        0,
      ),
    }));

    // Completed sessions first, then rating, then badges.
    ranked.sort(
      (a, b) =>
        b.completedSessions - a.completedSessions ||
        b.ratingAvg - a.ratingAvg ||
        b.badgeCount - a.badgeCount ||
        a.name.localeCompare(b.name),
    );

    return ranked.slice(0, 50);
  }
}
