import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../../../common/decorators/current-user.decorator';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { applyChanges } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import type { AddressDto } from './dto/address.dto';
import { Address } from './entities/address.entity';

@Injectable()
export class AddressesService {
  constructor(@InjectRepository(Address) private readonly addresses: Repository<Address>) {}

  /** Finds addresses by the email of the account that owns them. */
  findByAccount(email: string): Promise<Address[]> {
    return this.addresses.find({ where: { user: { email } }, order: { createdAt: 'ASC' } });
  }

  create(dto: AddressDto, user: AuthUser): Promise<Address> {
    return this.addresses.save({ ...dto, userSlug: user.slug, slug: uniqueSlug('address') });
  }

  async update(slug: string, dto: AddressDto, user: AuthUser): Promise<Address> {
    const address = await this.findOwned(slug, user);
    return this.addresses.save(applyChanges(address, dto));
  }

  async remove(slug: string, user: AuthUser): Promise<Address> {
    const address = await this.findOwned(slug, user);
    await this.addresses.delete({ slug });
    return address;
  }

  private async findOwned(slug: string, user: AuthUser): Promise<Address> {
    const address = await this.addresses.findOneByOrFail({ slug });
    assertSelfOrAdmin(user, { slug: address.userSlug });
    return address;
  }
}
