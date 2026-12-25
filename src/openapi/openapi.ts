import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger';

export function buildOpenApi(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder().setTitle('EaseShopping API').setVersion('1.0').addBearerAuth().build();
  return SwaggerModule.createDocument(app, config, {
    operationIdFactory: (controllerKey, methodKey) => {
      const name = controllerKey.replace(/Controller$/, '');
      return `${name.charAt(0).toLowerCase()}${name.slice(1)}_${methodKey}`;
    },
  });
}
