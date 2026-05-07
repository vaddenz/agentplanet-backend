import { Injectable } from '@nestjs/common'
import { Template, AgentProfile } from '@/generated/prisma/client'
import { PrismaService } from '@/common/prisma/prisma.service'

@Injectable()
export class TemplateConfigService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 生成OpenClaw配置文件
   */
  async generateOpenClawConfig(slug: string): Promise<Record<string, any>> {
    const template = await this.prisma.template.findUnique({
      where: { slug },
      include: {
        agents: {
          orderBy: {
            role: 'asc', // or name, since order is gone? Seed doesn't set order.
          },
        },
      },
    })

    if (!template) {
      throw new Error('Template not found')
    }

    const profiles: Record<string, any> = {}

    for (const agent of template.agents) {
      const config = (agent.config as Record<string, any>) || {}

      profiles[agent.slug] = {
        model: {
          primary: config.modelPrimary,
          ...(config.modelFallback && { fallback: config.modelFallback }),
        },
        ...(config.systemPrompt && { systemPrompt: config.systemPrompt }),
        ...(config.temperature &&
          config.temperature !== 0.7 && {
            temperature: config.temperature,
          }),
        ...(config.maxTokens && { maxTokens: config.maxTokens }),
        ...(config.toolPolicy && { tools: config.toolPolicy }),
        ...(config.sandboxMode &&
          config.sandboxMode !== 'non-main' && {
            sandbox: config.sandboxMode,
          }),
        // 模板特定的角色名和描述
        roleName: agent.name,
        roleDescription: agent.description,
        ...(config.spawnCommand && { spawnCommand: config.spawnCommand }),
        ...(config.canSpawn &&
          config.canSpawn.length > 0 && { canSpawn: config.canSpawn }),
      }
    }

    return {
      agents: {
        profiles,
        ...(template.teamConfig && { team: template.teamConfig }),
      },
    }
  }

  /**
   * 生成带注释的JSON配置文本
   */
  async generateConfigText(slug: string): Promise<string> {
    const config = await this.generateOpenClawConfig(slug)
    const template = await this.prisma.template.findUnique({
      where: { slug },
      include: {
        agents: true,
      },
    })

    if (!template) {
      throw new Error('Template not found')
    }

    const comments = [
      `// Template: ${template.name}`,
      `// Description: ${template.description}`,
      `// Generated at: ${new Date().toISOString()}`,
      '',
      '// Agent Roles:',
      ...template.agents.map((a) => `// - ${a.name}: ${a.description}`),
      '',
    ]

    return comments.join('\n') + JSON.stringify(config, null, 2)
  }
}
