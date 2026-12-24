import type { EntityManager } from 'typeorm';
import { AD_PLACES, Advertisement } from '../../modules/content/advertisements/entities/advertisement.entity';
import { FLASH_SALE_BANNER, FlashSale } from '../../modules/content/flash-sale/entities/flash-sale.entity';
import { Seo } from '../../modules/content/seo/entities/seo.entity';
import { insertMissing } from './seeding';

const SEO_TOPICS = ['Home', 'Shop', 'Flash Sale', 'Blog', 'About Us', 'Contact Us'];

/** The rows that the admin screens can edit but not add. */
export async function seedSiteContent(manager: EntityManager): Promise<void> {
  await insertMissing(
    manager,
    Advertisement,
    Object.entries(AD_PLACES).map(([place, adName]) => ({ slug: `ad_${place}`, adName, status: 'inactive' })),
  );
  await insertMissing(
    manager,
    Seo,
    SEO_TOPICS.map((topic) => ({ slug: `seo_${topic.toLowerCase().replace(/ /g, '_')}`, topic })),
  );
  await insertMissing(manager, FlashSale, [
    { slug: 'flash_sale_banner', name: FLASH_SALE_BANNER, status: 'inactive' },
  ]);
}
