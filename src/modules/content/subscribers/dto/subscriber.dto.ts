import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SubscribeDto {
  @IsEmail()
  email: string;
}

/** Says nothing about whether the address was already subscribed. */
export class SubscribeResponse {
  email: string;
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
