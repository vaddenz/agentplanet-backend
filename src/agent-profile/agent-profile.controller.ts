import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common'
import { AgentProfileService } from './agent-profile.service'
import { AgentProfile } from '@/generated/prisma/client'

@Controller('agent-profiles')
export class AgentProfileController {
  constructor(private readonly agentProfileService: AgentProfileService) {}

  @Get()
  async findAll(): Promise<AgentProfile[]> {
    return this.agentProfileService.findAll()
  }

  @Get(':slug')
  async findBySlug(@Param('slug') slug: string): Promise<AgentProfile | null> {
    return this.agentProfileService.findBySlug(slug)
  }

  // @Post()
  // async create(
  //   @Body()
  //   data: {
  //     slug: string
  //     name: string
  //     description: string
  //     role: string
  //     templateId: string
  //     parentId?: string
  //     managedAgentIds?: string[]
  //     workspaceFiles?: any
  //     config: Record<string, any>
  //   }
  // ): Promise<AgentProfile> {
  //   return this.agentProfileService.create(data)
  // }

  // @Put(':slug')
  // async update(
  //   @Param('slug') slug: string,
  //   @Body()
  //   data: {
  //     name?: string
  //     description?: string
  //     role?: string
  //     parentId?: string
  //     managedAgentIds?: string[]
  //     workspaceFiles?: any
  //     config?: Record<string, any>
  //   }
  // ): Promise<AgentProfile> {
  //   return this.agentProfileService.update(slug, data)
  // }

  // @Delete(':slug')
  // async delete(@Param('slug') slug: string): Promise<AgentProfile> {
  //   return this.agentProfileService.delete(slug)
  // }
}
