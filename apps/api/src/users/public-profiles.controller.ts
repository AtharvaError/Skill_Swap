import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { UsersService } from './users.service';

/** Signed-out access to profiles their owners chose to make public. */
@Controller('public/profiles')
export class PublicProfilesController {
  constructor(private usersService: UsersService) {}

  @Get()
  list() {
    return this.usersService.listIndexableProfiles();
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.getIndexableProfile(id);
  }
}
