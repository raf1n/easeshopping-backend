import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { OptionalAuth, Public, Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { PagedQueryDto } from '../../../common/dto/list-query.dto';
import { MessageResponse } from '../../../common/dto/message-response.dto';
import { LimitEmails } from '../../accounts/auth/rate-limits';
import {
  NewsletterDto,
  NewsletterResult,
  SubscribeDto,
  SubscribeResponse,
  SubscriberPage,
  UnsubscribeDto,
} from './dto/subscriber.dto';
import { Subscriber } from './entities/subscriber.entity';
import { SubscribersService } from './subscribers.service';

@Roles('admin')
@Controller('subscriber')
export class SubscribersController {
  constructor(private readonly subscribersService: SubscribersService) {}

  @OptionalAuth()
  @UseGuards(ThrottlerGuard)
  @LimitEmails()
  @Post()
  subscribe(@Body() { email }: SubscribeDto, @CurrentUser() user?: AuthUser): Promise<SubscribeResponse> {
    return this.subscribersService.subscribe(email, user?.slug);
  }

  /** The newsletter links to a storefront page that sends this. Using the link twice does no harm. */
  @Public()
  @Post('unsubscribe')
  async unsubscribe(@Body() { token }: UnsubscribeDto): Promise<MessageResponse> {
    await this.subscribersService.unsubscribe(token);
    return { message: 'You will not get the newsletter any more' };
  }

  @Post('send-email')
  sendNewsletter(@Body() dto: NewsletterDto): Promise<NewsletterResult> {
    return this.subscribersService.sendNewsletter(dto);
  }

  @Get()
  findAll(@Query() query: PagedQueryDto): Promise<SubscriberPage> {
    return this.subscribersService.findAll(query);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<Subscriber> {
    return this.subscribersService.remove(slug);
  }
}
