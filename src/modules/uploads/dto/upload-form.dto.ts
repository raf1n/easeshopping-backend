import { ApiProperty } from '@nestjs/swagger';

/** Permission to upload one picture. The browser sends it to `url`, as a form with `fields` and the `file`. */
export class UploadForm {
  url: string;

  @ApiProperty({ type: 'object', additionalProperties: { type: 'string' } })
  fields: Record<string, string>;
}
