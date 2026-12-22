import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { userSummarySelect } from '../users/user-summary';
import { visibleTo } from '../users/visibility';
import { CreateOfferedSkillDto } from './dto/create-offered-skill.dto';
import { CreateSkillPostDto } from './dto/create-skill-post.dto';
import { CreateWantedSkillDto } from './dto/create-wanted-skill.dto';

const POST_LIFETIME_MS = 60 * 24 * 60 * 60 * 1000;
const MAX_OPEN_POSTS = 5;

export const SKILL_CATALOG = [
  {
    category: 'Programming',
    items: ['Python', 'JavaScript', 'TypeScript', 'Go', 'SQL'],
  },
  {
    category: 'Design',
    items: ['UI Design', 'UX Research', 'Figma', 'Illustration'],
  },
  {
    category: 'Personal Growth',
    items: ['Public Speaking', 'Time Management', 'Leadership'],
  },
  {
    category: 'Music',
    items: ['Guitar', 'Piano', 'Singing', 'Music Theory'],
  },
  {
    category: 'Career',
    items: ['Resume Review', 'Interview Coaching', 'Networking'],
  },
];

@Injectable()
export class SkillsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Open "skill wanted" posts from the last 60 days by people the viewer
   * may see, with a flag for the skills the viewer can teach.
   */
  async listPosts(viewerId: string) {
    const [posts, offered] = await Promise.all([
      this.prisma.skillPost.findMany({
        where: {
          closedAt: null,
          createdAt: { gte: new Date(Date.now() - POST_LIFETIME_MS) },
          OR: [{ userId: viewerId }, { user: visibleTo(viewerId) }],
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          id: true,
          note: true,
          createdAt: true,
          skill: { select: { id: true, name: true } },
          user: { select: userSummarySelect },
        },
      }),
      this.prisma.offeredSkill.findMany({
        where: { userId: viewerId },
        select: { skillId: true },
      }),
    ]);
    const teaches = new Set(offered.map((o) => o.skillId));
    return posts.map((post) => ({
      ...post,
      mine: post.user.id === viewerId,
      youTeach: teaches.has(post.skill.id),
    }));
  }

  /** Posts a request and adds the skill to the author's wanted list. */
  async createPost(userId: string, dto: CreateSkillPostDto) {
    const open = await this.prisma.skillPost.count({
      where: { userId, closedAt: null },
    });
    if (open >= MAX_OPEN_POSTS) {
      throw new BadRequestException(
        `You can have ${MAX_OPEN_POSTS} open posts. Take one down to post another.`,
      );
    }
    const skill = await this.getOrCreateSkill(dto.name);
    await this.prisma.wantedSkill.upsert({
      where: { userId_skillId: { userId, skillId: skill.id } },
      update: {},
      create: { userId, skillId: skill.id },
    });
    return this.prisma.skillPost.create({
      data: { userId, skillId: skill.id, note: dto.note },
      select: { id: true },
    });
  }

  async closePost(userId: string, postId: string) {
    const { count } = await this.prisma.skillPost.updateMany({
      where: { id: postId, userId, closedAt: null },
      data: { closedAt: new Date() },
    });
    if (count === 0) throw new NotFoundException('Post not found');
  }

  getCatalog() {
    return SKILL_CATALOG.reduce<Record<string, string[]>>((groups, group) => {
      groups[group.category] = group.items;
      return groups;
    }, {});
  }

  /**
   * Skills are matched by name, so "python" and "Python" must resolve to the
   * same row. Catalog skills keep their canonical spelling and category.
   */
  async getOrCreateSkill(name: string, category?: string) {
    const normalizedName = name.trim().replace(/\s+/g, ' ');
    if (!normalizedName) {
      throw new BadRequestException('Skill name is required');
    }

    const existing = await this.prisma.skill.findFirst({
      where: { name: { equals: normalizedName, mode: 'insensitive' } },
    });
    if (existing) return existing;

    const catalogGroup = SKILL_CATALOG.find((group) =>
      group.items.some(
        (item) => item.toLowerCase() === normalizedName.toLowerCase(),
      ),
    );
    const catalogName = catalogGroup?.items.find(
      (item) => item.toLowerCase() === normalizedName.toLowerCase(),
    );

    try {
      return await this.prisma.skill.create({
        data: {
          name: catalogName ?? normalizedName,
          category: catalogGroup?.category ?? (category?.trim() || 'Custom'),
        },
      });
    } catch (error) {
      // Two users adding the same new skill at once: the loser reads the row.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return this.prisma.skill.findFirstOrThrow({
          where: { name: { equals: normalizedName, mode: 'insensitive' } },
        });
      }
      throw error;
    }
  }

  async listOffered(userId: string) {
    return this.prisma.offeredSkill.findMany({
      where: { userId },
      include: { skill: true },
      orderBy: { skill: { name: 'asc' } },
    });
  }

  async listWanted(userId: string) {
    return this.prisma.wantedSkill.findMany({
      where: { userId },
      include: { skill: true },
      orderBy: { skill: { name: 'asc' } },
    });
  }

  async addOffered(userId: string, dto: CreateOfferedSkillDto) {
    const skill = await this.getOrCreateSkill(dto.name, dto.category);
    return this.prisma.offeredSkill.upsert({
      where: {
        userId_skillId: {
          userId,
          skillId: skill.id,
        },
      },
      update: {
        proficiency: dto.proficiency,
      },
      create: {
        userId,
        skillId: skill.id,
        proficiency: dto.proficiency,
      },
    });
  }

  async removeOffered(userId: string, skillId: string) {
    await this.prisma.offeredSkill.deleteMany({
      where: { userId, skillId },
    });
  }

  async addWanted(userId: string, dto: CreateWantedSkillDto) {
    const skill = await this.getOrCreateSkill(dto.name, dto.category);
    return this.prisma.wantedSkill.upsert({
      where: {
        userId_skillId: {
          userId,
          skillId: skill.id,
        },
      },
      update: {},
      create: {
        userId,
        skillId: skill.id,
      },
    });
  }

  async removeWanted(userId: string, skillId: string) {
    await this.prisma.wantedSkill.deleteMany({
      where: { userId, skillId },
    });
  }
}
