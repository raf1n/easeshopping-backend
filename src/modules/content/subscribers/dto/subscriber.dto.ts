import { OmitType } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';
import { PageOf } from '../../../../common/dto/page.dto';
import { Subscriber } from '../entities/subscriber.entity';

/** Without the link to the account, which needs no loading. */
export class SubscriberRecord extends OmitType(Subscriber, ['user'] as const) {}

export class SubscribeDto {
  @IsEmail()
  email: string;
}

export class SubscriberPage extends PageOf(SubscriberRecord) {}

/** Says nothing about whether the address was already subscribed. */
export class SubscribeResponse {
  email: string;
}

export class UnsubscribeDto {
  /** From the link in the email. It is the subscription's ID, which only that email contains. */
  @IsUUID()
  token: string;
}

export class NewsletterDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  subject: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20_000)
  message: string;
}

export class NewsletterResult {
  sent: number;
  failed: number;
}
