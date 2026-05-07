import { Module } from '@nestjs/common'
import { TemplateService } from './template.service'
import { TemplateController } from './template.controller'
import { TemplateConfigService } from './template-config.service'
import { GenerateTemplateCommand } from './commands/generate-template.command'
import { AIModule } from '@/ai/ai.module'
import { S3Client } from '@/common/clients/s3.client'

@Module({
  imports: [AIModule],
  controllers: [TemplateController],
  providers: [
    TemplateService,
    TemplateConfigService,
    S3Client,
    GenerateTemplateCommand,
  ],
})
export class TemplateModule {}
