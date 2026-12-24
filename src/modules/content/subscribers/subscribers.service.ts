import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ListQueryDto } from '../../../common/dto/list-query.dto';
import { applySearch, applySort } from '../../../common/utils/list-query';
import { removeOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import type { Env } from '../../../config/env';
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

  findAll(query: ListQueryDto): Promise<Subscriber[]> {
    const qb = this.subscribers.createQueryBuilder('subscriber');
    applySearch(qb, 'subscriber.email', query.search);
    return applySort(qb, query).getMany();
  }

  /** Sends one email per subscriber, so that nobody sees the others' addresses. */
  async sendNewsletter({ subject, message }: NewsletterDto): Promise<NewsletterResult> {
    this.mailService.assertConfigured();
    const subscribers = await this.subscribers.find();
    const results = await Promise.allSettled(
      subscribers.map(({ email, id }) => {
        const link = `${this.config.get('FRONTEND_URL', { infer: true })}/unsubscribe?token=${id}`;
        return this.mailService.send({
          to: email,
          subject,
          text: `${message}\n\nTo stop these emails, open ${link}`,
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
