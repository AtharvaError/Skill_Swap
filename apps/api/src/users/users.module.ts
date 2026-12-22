import { Module } from '@nestjs/common';
import { CalendarModule } from '../calendar/calendar.module';
import { UsersController } from './users.controller';
import { LeaderboardController } from './leaderboard.controller';
import { PublicProfilesController } from './public-profiles.controller';
import { UsersService } from './users.service';

@Module({
  imports: [CalendarModule],
  controllers: [
    UsersController,
    LeaderboardController,
    PublicProfilesController,
  ],
  providers: [UsersService],
})
export class UsersModule {}
