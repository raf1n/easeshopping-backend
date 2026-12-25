import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { sign, UploadsService } from './uploads.service';

const settings = {
  CLOUDINARY_CLOUD_NAME: 'shop',
  CLOUDINARY_API_KEY: '1234',
  CLOUDINARY_API_SECRET: 'abcd',
};

describe('sign', () => {
  it('matches the example in the documentation of Cloudinary', () => {
    const fields = {
      timestamp: '1315060510',
      public_id: 'sample_image',
      eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop',
    };
    expect(sign(fields, 'abcd')).toBe('bfd09f95f331f558cbd1320e67aa8d488770583e');
  });
});

describe('UploadsService', () => {
  const createForm = (changes: object = {}) =>
    new UploadsService(new ConfigService({ ...settings, ...changes })).createForm();

  it('signs everything it asks the browser to send, except the key', () => {
    const { url, fields } = createForm();
    const { api_key, signature, ...signed } = fields;
    expect(url).toBe('https://api.cloudinary.com/v1_1/shop/image/upload');
    expect(api_key).toBe('1234');
    expect(signature).toBe(sign(signed, 'abcd'));
    expect(signed).toMatchObject({ allowed_formats: 'jpg,png,webp,avif', overwrite: 'false' });
  });

  it('gives every upload a name of its own', () => {
    expect(createForm().fields.public_id).not.toBe(createForm().fields.public_id);
  });

  it('never gives the secret away', () => {
    expect(JSON.stringify(createForm({ CLOUDINARY_API_SECRET: 'top-secret' }))).not.toContain('top-secret');
  });

  it.each(Object.keys(settings))('answers 503 without %s', (name) => {
    expect(() => createForm({ [name]: undefined })).toThrow(ServiceUnavailableException);
  });
});
