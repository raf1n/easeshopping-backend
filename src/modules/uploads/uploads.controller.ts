import { Controller, Post, UseGuards } from '@nestjs/common';
import { minutes, Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { UploadForm } from './dto/upload-form.dto';
import { UploadsService } from './uploads.service';

@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  /** Call this once for each picture. */
  @UseGuards(ThrottlerGuard)
  @Throttle({ visitor: { ttl: minutes(15), limit: 100 } })
  @Post()
  create(): UploadForm {
    return this.uploads.createForm();
  }
}
