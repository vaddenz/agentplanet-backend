import { Injectable } from '@nestjs/common'
import { AgentProfile } from '@/generated/prisma/client'
import { PrismaService } from '@/common/prisma/prisma.service'

@Injectable()
export class AgentProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<AgentProfile[]> {
    return this.prisma.agentProfile.findMany({
      orderBy: { id: 'desc' },
    })
  }

  async findBySlug(slug: string): Promise<AgentProfile | null> {
    return this.prisma.agentProfile.findFirst({
      where: { slug },
    })
  }

  async create(data: {
    slug: string
    name: string
    nameZh: string
    description: string
    descriptionZh: string
    role: string
    roleZh: string
    templateId: string
    parentId?: string
    managedAgentIds?: string[]
    workspaceFiles?: any
    config: Record<string, any>
  }): Promise<AgentProfile> {
    const { parentId, templateId, ...rest } = data
    return this.prisma.agentProfile.create({
      data: {
        ...rest,
        template: { connect: { id: templateId } },
        ...(parentId && { parent: { connect: { id: parentId } } }),
        managedAgentIds: data.managedAgentIds || [],
        workspaceFiles: data.workspaceFiles || [],
        config: data.config || {},
      },
    })
  }

  async update(
    slug: string,
    data: {
      name?: string
      description?: string
      role?: string
      parentId?: string
      managedAgentIds?: string[]
      workspaceFiles?: any
      config?: Record<string, any>
    }
  ): Promise<AgentProfile> {
    const agent = await this.prisma.agentProfile.findFirst({
      where: { slug },
    })

    if (!agent) {
      throw new Error('Agent profile not found')
    }

    const { parentId, ...rest } = data

    return this.prisma.agentProfile.update({
      where: { id: agent.id },
      data: {
        ...rest,
        ...(parentId && { parent: { connect: { id: parentId } } }),
        config: data.config || undefined,
      },
    })
  }

  async delete(slug: string): Promise<AgentProfile> {
    const agent = await this.prisma.agentProfile.findFirst({
      where: { slug },
    })

    if (!agent) {
      throw new Error('Agent profile not found')
    }

    return this.prisma.agentProfile.delete({
      where: { id: agent.id },
    })
  }
}
