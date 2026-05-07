import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Template, Prisma, TemplateStatus } from '@/generated/prisma/client'
import { PrismaService } from '@/common/prisma/prisma.service'

@Injectable()
export class TemplateService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService
  ) {}

  async findAll(params: {
    category?: string
    status?: TemplateStatus
    keyword?: string
  }): Promise<Template[]> {
    const where: Prisma.TemplateWhereInput = {
      status: params.status || TemplateStatus.PUBLISHED,
    }

    if (params.category) {
      where.category = params.category
    }

    if (params.keyword) {
      where.OR = [
        { name: { contains: params.keyword, mode: 'insensitive' } },
        { nameZh: { contains: params.keyword, mode: 'insensitive' } },
        { description: { contains: params.keyword, mode: 'insensitive' } },
        { descriptionZh: { contains: params.keyword, mode: 'insensitive' } },
      ]
    }

    return this.prisma.template.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })
  }

  async findBySlug(
    slug: string
  ): Promise<(Template & { agents: any[] }) | null> {
    const template = await this.prisma.template.findUnique({
      where: { slug },
      include: {
        agents: {
          include: {
            children: true,
          },
          orderBy: {
            role: 'asc',
          },
        },
      },
    })

    if (!template) return null

    const agents = template.agents

    return {
      ...template,
      agents,
    }
  }

  async create(data: {
    slug: string
    name: string
    nameZh: string
    description: string
    descriptionZh: string
    category: string
    thumbnail?: string
    teamConfig?: Record<string, any>
    status?: TemplateStatus
  }): Promise<Template> {
    return this.prisma.template.create({
      data: {
        ...data,
        teamConfig: data.teamConfig || undefined,
      },
    })
  }

  async update(
    slug: string,
    data: {
      name?: string
      nameZh?: string
      description?: string
      descriptionZh?: string
      category?: string
      thumbnail?: string
      teamConfig?: Record<string, any>
      status?: TemplateStatus
    }
  ): Promise<Template> {
    return this.prisma.template.update({
      where: { slug },
      data: {
        ...data,
        teamConfig: data.teamConfig || undefined,
      },
    })
  }

  async delete(slug: string): Promise<Template> {
    return this.prisma.template.delete({
      where: { slug },
    })
  }

  async addAgent(data: {
    templateId: string
    agentProfileId: string
    roleName: string
    roleNameZh?: string
    roleDescription?: string
    roleDescriptionZh?: string
    order?: number
    parentId?: string
  }) {
    // Fetch base profile to copy from
    const baseProfile = await this.prisma.agentProfile.findUnique({
      where: { id: data.agentProfileId },
    })

    if (!baseProfile) {
      throw new Error('Base agent profile not found')
    }

    const baseConfig = (baseProfile.config as Record<string, any>) || {}
    const newConfig = {
      ...baseConfig,
    }

    return this.prisma.agentProfile.create({
      data: {
        template: { connect: { id: data.templateId } },
        slug: `${baseProfile.slug}-${Date.now()}`, // Ensure unique slug
        name: data.roleName,
        nameZh: data.roleNameZh || baseProfile.nameZh,
        description: data.roleDescription || baseProfile.description,
        descriptionZh: data.roleDescriptionZh || baseProfile.descriptionZh,
        role: baseProfile.role,
        roleZh: baseProfile.roleZh,
        ...(data.parentId && { parent: { connect: { id: data.parentId } } }),
        managedAgentIds: [],
        workspaceFiles: (baseProfile.workspaceFiles as any) || [],
        config: newConfig,
      },
    })
  }

  async recordDownload(slug: string, sessionId: string): Promise<void> {
    await this.prisma.template.update({
      where: { slug },
      data: {
        downloadCount: {
          increment: 1,
        },
      },
    })
  }

  async generateInstallInstructions(slug: string): Promise<string> {
    const template = await this.findBySlug(slug)
    if (!template) {
      throw new Error(`Template with slug "${slug}" not found`)
    }

    const teamConfigSection =
      template.teamConfig && Object.keys(template.teamConfig).length > 0
        ? `## Team Configuration

\`\`\`json
${JSON.stringify(template.teamConfig, null, 2)}
\`\`\`
`
        : ''

    const advertisedHost = this.configService.get<string>(
      'app.advertisedHost',
      'localhost'
    )
    const domain = advertisedHost.replace(/^https?:\/\//, '')

    return `# ${template.name} Deployment Guide

${template.description}

## Overview
- Category: ${template.category}
- Total Agents: ${template.agents.length}

## Included Agents

${template.agents.map((agent) => this.renderAgentSection(agent, template.agents)).join('\n\n')}

## Installation Steps

Please follow these steps to install and configure each Agent individually.

${template.agents.map((agent) => this.renderAgentInstallStep(agent)).join('\n\n')}

## Configure Routes and Start

After all Agents are created, configure routes as needed and restart the service.

1. **Backup OpenClaw Configuration**
   Backup the OpenClaw configuration file (typically located at \`~/.openclaw/openclaw.json\`), ensuring you can rollback if modifications cause issues.

2. **Configure Routes**
   Record each Agent's ID and modify the \`bindings\` section of the OpenClaw configuration file to add routes for the newly created agents according to user requirements.

3. **Validate Configuration**
   Run the following command to validate the configuration:

   openclaw config validate

4. **Restart to Apply**
   After successful configuration validation, restart OpenClaw with:

   openclaw gateway restart


${teamConfigSection}
---
If you encounter errors during deployment, please contact this email for assistance: contact@${domain}
Template ID: ${template.id}
Created At: ${template.createdAt.toISOString()}
`
  }

  private renderAgentSection(agent: any, allAgents: any[]): string {
    const workspaceFiles = (agent.workspaceFiles as any[]) || []
    const parent = agent.parentId
      ? allAgents.find((a) => a.id === agent.parentId)
      : null
    const children = allAgents.filter((a) => a.parentId === agent.id)

    return [
      `### ${agent.name} (${agent.slug})`,
      `- Role: ${agent.role}`,
      agent.description ? `- Description: ${agent.description}` : null,
      workspaceFiles.length > 0
        ? `- Workspace Files: ${workspaceFiles.length} files\n${workspaceFiles.map((f) => `  - ${f.name}`).join('\n')}`
        : null,
      parent ? `- Parent Agent: ${parent.slug}` : null,
      children.length > 0
        ? `- Managed Agents: ${children.map((c) => c.slug).join(', ')}`
        : null,
    ]
      .filter(Boolean)
      .join('\n')
  }

  private renderAgentInstallStep(agent: any): string {
    const workspaceFiles = (agent.workspaceFiles as any[]) || []
    const zipFile = workspaceFiles.find((f) => f.name === 'workspace.zip')
    const otherFiles = workspaceFiles.filter((f) => f.name !== 'workspace.zip')

    let deployStep = ''

    if (zipFile && zipFile.key) {
      deployStep = `4. **Deploy Workspace Files**
   Download and extract workspace files to the Agent's workspace directory:
   \`\`\`bash
   # Navigate to temporary directory
   cd /tmp

   # Download workspace files
   curl -L -o workspace.zip "${this.getPublicUrl(zipFile.key)}"

   # Extract to Agent workspace (replace <WORKSPACE_PATH> with actual path)
   unzip -o workspace.zip -d <WORKSPACE_PATH>

   # Clean up temporary files
   rm workspace.zip
   \`\`\`
`
    } else if (otherFiles.length > 0) {
      const downloadCommands = otherFiles
        .map(
          (f) =>
            `   curl -L -o "<WORKSPACE_PATH>/${f.name}" "${this.getPublicUrl(f.key)}"`
        )
        .join('\n')

      deployStep = `4. **Deploy Workspace Files**
   This Agent contains individual workspace files, please download them separately to the Agent workspace directory:
   \`\`\`bash
${downloadCommands}
   \`\`\`
`
    } else {
      deployStep = `4. **Deploy Workspace Files**
   *This Agent does not have a pre-configured workspace.zip file, please skip this step or configure manually.*`
    }

    return `### Installing Agent: ${agent.slug}

1. **Check for Duplicate Agents**
   Run the following command to ensure no agent with the same name exists:
   \`\`\`bash
   openclaw agents list
   \`\`\`

2. **Create Agent**
   Run the following command to create the Agent:
   \`\`\`bash
   openclaw agents add ${agent.slug}
   \`\`\`

3. **Get Workspace Path**
   Run the following command to view the workspace path for the newly created Agent:
   \`\`\`bash
   openclaw agents list
   \`\`\`
   *Please note the Workspace path corresponding to this Agent, subsequent steps will use \`<WORKSPACE_PATH>\` to refer to this path.*

${deployStep}

---`
  }

  private getPublicUrl(key: string): string {
    let prefix = this.configService.get('storage.publicUrlPrefix')
    if (!prefix) {
      prefix = ''
    }
    if (!prefix.endsWith('/')) {
      prefix += '/'
    }
    if (!key.startsWith('/')) {
      key = `/${key}`
    }
    return `${prefix}${key}`
  }
}
