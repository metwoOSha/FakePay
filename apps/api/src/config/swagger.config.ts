import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication): void {
    const config = new DocumentBuilder()
        .setTitle('FakePay API')
        .setDescription('A fake payment provider for test payments. Authenticate with your secret key: `Authorization: Bearer sk_test_…`')
        .setVersion('1.0')
        .addBearerAuth({ type: 'http', scheme: 'bearer', description: 'Secret API key, sk_test_…' })
        .build();
    const document = SwaggerModule.createDocument(app, config);
    // /docs is the docs page of the web app
    SwaggerModule.setup('api-reference', app, document);
}
