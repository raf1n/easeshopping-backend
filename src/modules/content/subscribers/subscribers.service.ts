import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { PagedQueryDto } from '../../../common/dto/list-query.dto';
import type { Page } from '../../../common/dto/page.dto';
import { applySearch, applySort, findPage } from '../../../common/utils/list-query';
import { removeOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import type { Env } from '../../../config/env';
import { composeEmail } from '../../mail/compose-email';
import { MailService } from '../../mail/mail.service';
import type { NewsletterDto, NewsletterResult, SubscribeResponse } from './dto/subscriber.dto';
import { Subscriber } from './entities/subscriber.entity';

@Injectable()
export class SubscribersService {
  private readonly logger = new Logger(SubscribersService.name);

  constructor(
    @InjectRepository(Subscriber) private readonly subscribers: Repository<Subscriber>,
    private readonly mailService: MailService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /** Subscribing twice keeps the first subscription. */
  async subscribe(email: string, userSlug?: string): Promise<SubscribeResponse> {
    await this.subscribers
      .createQueryBuilder()
      .insert()
      .values({ email, userSlug, slug: uniqueSlug('subscriber') })
      .orIgnore()
      .execute();
    return { email: email.toLowerCase() };
  }

  findAll(query: PagedQueryDto): Promise<Page<Subscriber>> {
    const qb = this.subscribers.createQueryBuilder('subscriber');
    applySearch(qb, 'subscriber.email', query.search);
    return findPage(applySort(qb, query), query);
  }

  /** Sends one email per subscriber, so that nobody sees the others' addresses. */
  async sendNewsletter({ subject, message }: NewsletterDto): Promise<NewsletterResult> {
    this.mailService.assertConfigured();
    const shopUrl = this.config.get('FRONTEND_URL', { infer: true });
    const subscribers = await this.subscribers.find();
    const results = await Promise.allSettled(
      subscribers.map(({ email, id }) => {
        const link = `${shopUrl}/unsubscribe?token=${id}`;
        return this.mailService.send({
          to: email,
          subject,
          ...composeEmail({
            title: subject,
            message,
            button: { label: 'Visit the shop', url: shopUrl },
            note: 'You get this email because you subscribed to news from EaseShopping.',
            footerLink: { label: 'Stop these emails', url: link },
          }),
          headers: { 'List-Unsubscribe': `<${link}>` },
        });
      }),
    );
    const failed = results.filter((result) => result.status === 'rejected').length;
    if (failed) this.logger.warn(`${failed} of ${results.length} newsletter emails could not be sent`);
    return { sent: results.length - failed, failed };
  }

  async unsubscribe(token: string): Promise<void> {
    await this.subscribers.delete({ id: token });
  }

  remove(slug: string): Promise<Subscriber> {
    return removeOrFail(this.subscribers, { slug });
  }
}
