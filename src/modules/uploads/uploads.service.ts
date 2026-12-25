import { createHash, randomUUID } from 'node:crypto';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env';
import type { UploadForm } from './dto/upload-form.dto';

const FOLDER = 'easeshopping';

/** Lets browsers send pictures straight to Cloudinary, without ever seeing its secret. */
@Injectable()
export class UploadsService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  /** Cloudinary accepts the form for one hour. The fixed name makes it good for one picture only. */
  createForm(): UploadForm {
    const cloudName = this.config.get('CLOUDINARY_CLOUD_NAME', { infer: true });
    const apiKey = this.config.get('CLOUDINARY_API_KEY', { infer: true });
    const secret = this.config.get('CLOUDINARY_API_SECRET', { infer: true });
    if (!cloudName || !apiKey || !secret) {
      throw new ServiceUnavailableException('Picture uploads are not configured');
    }

    const fields = {
      allowed_formats: 'jpg,png,webp,avif',
      overwrite: 'false',
      public_id: `${FOLDER}/${randomUUID()}`,
      timestamp: String(Math.floor(Date.now() / 1000)),
      // Makes larger pictures smaller before they are stored.
      transformation: 'c_limit,h_2000,w_2000',
    };
    return {
      url: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      fields: { ...fields, api_key: apiKey, signature: sign(fields, secret) },
    };
  }
}

/** See https://cloudinary.com/documentation/authentication_signatures */
export function sign(fields: Record<string, string>, secret: string): string {
  const text = Object.keys(fields)
    .sort()
    .map((name) => `${name}=${fields[name]}`)
    .join('&');
  return createHash('sha1')
    .update(text + secret)
    .digest('hex');
}
