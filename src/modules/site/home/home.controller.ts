import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { HomePage, SiteData, SiteDataWithUser } from './dto/home.dto';
import { HomeService } from './home.service';

@Controller()
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  @Public()
  @Get('wo-user')
  getSiteData(): Promise<SiteData> {
    return this.homeService.getSiteData();
  }

  @Get('with-user/:slug')
  getSiteDataWithUser(@Param('slug') slug: string, @CurrentUser() user: AuthUser): Promise<SiteDataWithUser> {
    assertSelfOrAdmin(user, { slug });
    return this.homeService.getSiteDataWithUser(slug);
  }

  @Public()
  @Get('home')
  getHomePage(): Promise<HomePage> {
    return this.homeService.getHomePage();
  }
}
