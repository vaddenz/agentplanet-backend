import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Headers,
  Res,
} from '@nestjs/common'
import type { Response } from 'express'
import { TemplateService } from './template.service'
import { TemplateConfigService } from './template-config.service'
import { Template, TemplateStatus } from '@/generated/prisma/client'
import { Throttle } from '@nestjs/throttler'
import { THROTTLERS } from '@/common/guards/custom-throttler.guard'

@Controller('templates')
export class TemplateController {
  constructor(
    private readonly templateService: TemplateService,
    private readonly templateConfigService: TemplateConfigService
  ) {}

  @Get()
  async findAll(
    @Query('category') category?: string,
    @Query('status') status?: TemplateStatus,
    @Query('keyword') keyword?: string
  ): Promise<Template[]> {
    return this.templateService.findAll({
      category,
      status,
      keyword,
    })
  }

  @Get(':slug')
  async findBySlug(
    @Param('slug') slug: string
  ): Promise<(Template & { agents: any[] }) | null> {
    return this.templateService.findBySlug(slug)
  }

  @Post()
  async create(
    @Body()
    data: {
      slug: string
      name: string
      nameZh: string
      description: string
      descriptionZh: string
      category: string
      thumbnail?: string
      teamConfig?: Record<string, any>
      status?: TemplateStatus
    }
  ): Promise<Template> {
    return this.templateService.create(data)
  }

  // @Put(':slug')
  // async update(
  //   @Param('slug') slug: string,
  //   @Body()
  //   data: {
  //     name?: string
  //     nameZh?: string
  //     description?: string
  //     descriptionZh?: string
  //     category?: string
  //     thumbnail?: string
  //     teamConfig?: Record<string, any>
  //     status?: TemplateStatus
  //   }
  // ): Promise<Template> {
  //   return this.templateService.update(slug, data)
  // }

  // @Delete(':slug')
  // async delete(@Param('slug') slug: string): Promise<Template> {
  //   return this.templateService.delete(slug)
  // }

  // @Post(':slug/agents')
  // async addAgent(
  //   @Param('slug') slug: string,
  //   @Body()
  //   data: {
  //     agentProfileId: string
  //     roleName: string
  //     roleDescription?: string
  //     order?: number
  //     parentId?: string
  //   }
  // ) {
  //   const template = await this.templateService.findBySlug(slug)
  //   if (!template) {
  //     throw new Error('Template not found')
  //   }
  //   return this.templateService.addAgent({
  //     ...data,
  //     templateId: template.id,
  //   })
  // }

  @Get(':slug/config')
  async getConfig(
    @Param('slug') slug: string,
    @Headers('x-session-id') sessionId: string = 'anonymous',
    @Res() res: Response
  ): Promise<void> {
    // Record download
    await this.templateService.recordDownload(slug, sessionId)

    // Generate config
    const configText = await this.templateConfigService.generateConfigText(slug)

    // Set headers for file download
    res.setHeader('Content-Type', 'application/json')
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${slug}-openclaw.json"`
    )
    res.send(configText)
  }

  @Get(':slug/install')
  @Throttle(THROTTLERS.strict)
  async getInstallInstructions(
    @Param('slug') slug: string,
    @Res() res: Response
  ): Promise<void> {
    // Generate installation instructions
    const instructions =
      await this.templateService.generateInstallInstructions(slug)

    // Set headers for plaintext response
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.send(instructions)
  }

  @Post(':slug/download')
  async recordDownload(
    @Param('slug') slug: string,
    @Headers('x-session-id') sessionId: string = 'anonymous'
  ): Promise<{ success: boolean }> {
    await this.templateService.recordDownload(slug, sessionId)
    return { success: true }
  }
}
