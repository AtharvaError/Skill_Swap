import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../auth/auth.guard';
import { UserId } from '../auth/current-user.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  getMe(@UserId() userId: string) {
    return this.usersService.getMe(userId);
  }

  @Get('me/overview')
  getOverview(@UserId() userId: string) {
    return this.usersService.getOverview(userId);
  }

  @Get('me/notifications')
  getNotifications(@UserId() userId: string) {
    return this.usersService.getNotifications(userId);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Get('me/export')
  exportData(@UserId() userId: string) {
    return this.usersService.exportData(userId);
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Patch('me')
  updateProfile(@UserId() userId: string, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(userId, dto);
  }

  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @HttpCode(204)
  @Post(':id/endorsements/:skillId')
  async endorse(
    @UserId() viewerId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('skillId', ParseUUIDPipe) skillId: string,
  ) {
    await this.usersService.endorse(viewerId, id, skillId);
  }

  @HttpCode(204)
  @Delete(':id/endorsements/:skillId')
  async unendorse(
    @UserId() viewerId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('skillId', ParseUUIDPipe) skillId: string,
  ) {
    await this.usersService.unendorse(viewerId, id, skillId);
  }

  @Get(':id')
  getPublicProfile(
    @UserId() viewerId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.usersService.getPublicProfile(viewerId, id);
  }
}
