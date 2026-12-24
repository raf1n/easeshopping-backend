import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { OptionalAuth, Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { ListQueryDto } from '../../../common/dto/list-query.dto';
import { NewsletterDto, NewsletterResult, SubscribeDto, SubscribeResponse } from './dto/subscriber.dto';
import { Subscriber } from './entities/subscriber.entity';
import { SubscribersService } from './subscribers.service';

@Roles('admin')
@Controller('subscriber')
export class SubscribersController {
  constructor(private readonly subscribersService: SubscribersService) {}

  @OptionalAuth()
  @Post()
  subscribe(@Body() { email }: SubscribeDto, @CurrentUser() user?: AuthUser): Promise<SubscribeResponse> {
    return this.subscribersService.subscribe(email, user?.slug);
  }

  @Post('send-email')
  sendNewsletter(@Body() dto: NewsletterDto): Promise<NewsletterResult> {
    return this.subscribersService.sendNewsletter(dto);
  }

  @Get()
  findAll(@Query() query: ListQueryDto): Promise<Subscriber[]> {
    return this.subscribersService.findAll(query);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<Subscriber> {
    return this.subscribersService.remove(slug);
  }
}
