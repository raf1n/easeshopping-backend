import { BadRequestException, Controller, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { ApiBody, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-node';
import { Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { MessageResponse } from '../../../common/dto/message-response.dto';
import { Product } from '../products/entities/product.entity';
import { ProductImportService } from './product-import.service';

const MAX_FILE_BYTES = 2 * 1024 * 1024;

export class ImportResponse extends MessageResponse {
  savedProducts: Product[];
}

@Roles('seller', 'admin')
@Controller('file-upload')
export class ProductImportController {
  constructor(private readonly productImportService: ProductImportService) {}

  @Post('upload')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_FILE_BYTES, files: 1 },
      fileFilter: (_request, file, done) => {
        const isCsv = file.originalname.toLowerCase().endsWith('.csv');
        done(isCsv ? null : new BadRequestException('Only .csv files are accepted'), isCsv);
      },
    }),
  )
  async importProducts(
    @UploadedFile() file: { buffer: Buffer } | undefined,
    @CurrentUser() user: AuthUser,
  ): Promise<ImportResponse> {
    if (!file) throw new BadRequestException('Choose a .csv file');
    const savedProducts = await this.productImportService.importProducts(file.buffer, user);
    return { message: 'File uploaded and processed successfully', savedProducts };
  }
}
