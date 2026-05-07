import { Command, CommandRunner } from 'nest-commander'
import { Injectable } from '@nestjs/common'
import { PrismaService } from '@/common/prisma/prisma.service'
import { LLMService } from '@/ai/llm/llm.service'
import { PromptService } from '@/ai/prompt/prompt.service'
import { FileUtil, JSONUtil, RandomUtil } from '@/common/utils'
import { S3Client } from '@/common/clients/s3.client'
import { TemplateStatus } from '@/generated/prisma/client'

interface WorkspaceFile {
  name: string
  content: string
}

interface GeneratedAgent {
  id: string
  slug: string
  name: string
  nameZh?: string
  role: string
  roleZh?: string
  description?: string
  descriptionZh?: string
  avatar?: string
  parentSlug?: string
  workspaceFiles: WorkspaceFile[]
}

interface GeneratedTemplate {
  slug: string
  name: string
  nameZh?: string
  description: string
  descriptionZh?: string
  category: string
  thumbnail?: string
  teamConfig?: Record<string, any>
  agents: GeneratedAgent[]
}

@Command({
  name: 'generate-template',
  description: 'Generate a agents team template for specified purpose',
})
@Injectable()
export class GenerateTemplateCommand extends CommandRunner {
  constructor(
    private readonly prisma: PrismaService,
    private readonly promptService: PromptService,
    private readonly llmService: LLMService,
    private readonly s3: S3Client
  ) {
    super()
  }

  async run(inputs: string[], options: Record<string, any>): Promise<void> {
    const purpose = inputs[0]
    if (!purpose) {
      throw new Error('Purpose is required')
    }

    const prompt = await this.promptService.getPrompt('generate-template')
    console.log('🎯 Using prompt:', prompt.substring(0, 100) + '...')
    console.log('🎯 Generating template for purpose:', purpose)

    const completion = await this.llmService.createCompletion([
      {
        role: 'system',
        content: prompt,
      },
      {
        role: 'user',
        content: purpose,
      },
    ])

    console.log('🎯 LLM response received, parsing...')
    const responseContent = completion.choices[0].message.content || ''
    console.log(
      '✅ Raw response (first 500 chars):\n',
      responseContent.substring(0, 500)
    )
    console.log('✅ Token usage:\n', JSON.stringify(completion.usage))

    const generatedTemplate = JSONUtil.parseOrNull<GeneratedTemplate>(
      responseContent,
      { preprocess: true }
    )
    if (!generatedTemplate) {
      console.error(
        '❌ Failed to parse LLM response. Raw content:\n',
        responseContent
      )
      throw new Error('Failed to parse LLM response - invalid JSON format')
    }

    console.log(
      '✅ Successfully parsed template:\n',
      JSON.stringify(generatedTemplate)
    )

    // Validate required fields
    if (!generatedTemplate.slug) {
      throw new Error('Generated template must have a slug')
    }
    if (!generatedTemplate.name) {
      throw new Error('Generated template must have a name')
    }
    if (!generatedTemplate.description) {
      throw new Error('Generated template must have a description')
    }
    if (!generatedTemplate.category) {
      throw new Error('Generated template must have a category')
    }
    if (!generatedTemplate.agents || generatedTemplate.agents.length === 0) {
      throw new Error('Generated template must have at least one agent')
    }

    // Generate random IDs for each agent
    for (const agent of generatedTemplate.agents) {
      agent.id = RandomUtil.randomString()

      // Validate agent required fields
      if (!agent.slug) {
        throw new Error(`Agent ${agent.name || 'unnamed'} must have a slug`)
      }
      if (!agent.name) {
        throw new Error(`Agent ${agent.slug} must have a name`)
      }
      if (!agent.role) {
        throw new Error(`Agent ${agent.name} must have a role`)
      }
      if (!agent.workspaceFiles) {
        agent.workspaceFiles = []
      }
    }

    console.log('✅ Generated template:', generatedTemplate.name)
    console.log('✅ Agents:')
    console.table(
      generatedTemplate.agents.map((v) => {
        return {
          slug: v.slug,
          name: v.name,
          role: v.role,
          parentSlug: v.parentSlug || '-',
        }
      })
    )

    // Check if template with same slug already exists
    const existingTemplate = await this.prisma.template.findUnique({
      where: { slug: generatedTemplate.slug },
    })
    if (existingTemplate) {
      throw new Error(
        `Template with slug "${generatedTemplate.slug}" already exists`
      )
    }

    // Upload workspace files to S3
    console.log('🎯 Uploading workspace files...')
    const bucket = 'files'
    const agentFileMap = new Map<
      string,
      { name: string; key: string; bucket: string; size: number }[]
    >()

    for (const agent of generatedTemplate.agents) {
      const uploadedFiles: {
        name: string
        key: string
        bucket: string
        size: number
        type: string // File type, markdown, zip
      }[] = []

      for (const file of agent.workspaceFiles) {
        const uploaded = await this.s3.uploadText(bucket, file.content, {
          directory: agent.id,
          filename: file.name,
          generateRandomFilename: false,
          contentType: 'text/markdown',
        })
        uploadedFiles.push({
          name: file.name,
          key: uploaded.key,
          bucket: bucket,
          size: uploaded.size,
          type: 'markdown',
        })
      }

      agentFileMap.set(agent.slug, uploadedFiles)
    }

    // Create and upload zip archives for each agent
    console.log('🎯 Creating and uploading zip archives...')
    const agentZipMap = new Map<
      string,
      {
        name: string
        key: string
        bucket: string
        size: number
        type: string
      }
    >()

    for (const agent of generatedTemplate.agents) {
      if (agent.workspaceFiles.length === 0) {
        continue
      }

      // Prepare zip entries with naming convention: <file.name>
      const zipEntries = agent.workspaceFiles.map((file) => ({
        name: `${file.name}`,
        content: file.content,
      }))

      // Create zip archive
      const zipResult = await FileUtil.createZip(zipEntries)
      console.log(
        `  ✅ Created zip for ${agent.name}: ${FileUtil.formatSize(zipResult.size)}`
      )

      // Upload zip to S3
      const zipFileName = `workspace.zip`
      const zipUploadResult = await this.s3.uploadBuffer(
        bucket,
        zipResult.buffer,
        {
          directory: agent.id,
          filename: zipFileName,
          generateRandomFilename: false,
          contentType: 'application/zip',
        }
      )

      agentZipMap.set(agent.slug, {
        name: zipFileName,
        key: zipUploadResult.key,
        bucket: bucket,
        size: zipUploadResult.size,
        type: 'zip',
      })

      console.log(`  ✅ Uploaded zip for ${agent.name}: ${zipUploadResult.key}`)
    }

    // Create Template record
    console.log('🎯 Creating template record...')
    const template = await this.prisma.template.create({
      data: {
        slug: generatedTemplate.slug,
        name: generatedTemplate.name,
        nameZh: generatedTemplate.nameZh || generatedTemplate.name,
        description: generatedTemplate.description,
        descriptionZh:
          generatedTemplate.descriptionZh || generatedTemplate.description,
        category: generatedTemplate.category,
        thumbnail: generatedTemplate.thumbnail,
        teamConfig: generatedTemplate.teamConfig || {},
        status: TemplateStatus.PUBLISHED,
      },
    })
    console.log(`✅ Created template: ${template.name} (${template.id})`)

    // Create AgentProfile records
    console.log('🎯 Creating agent profile records...')
    const agentSlugToIdMap = new Map<string, string>()

    // First pass: create all agents without parent relation
    for (const agentData of generatedTemplate.agents) {
      const workspaceFiles = agentFileMap.get(agentData.slug) || []
      const zipFile = agentZipMap.get(agentData.slug) || null
      if (zipFile) {
        workspaceFiles.push(zipFile)
      }

      const agentProfile = await this.prisma.agentProfile.create({
        data: {
          id: agentData.id,
          slug: agentData.slug,
          name: agentData.name,
          nameZh: agentData.nameZh || agentData.name,
          description: agentData.description || null,
          descriptionZh:
            agentData.descriptionZh || agentData.description || null,
          role: agentData.role,
          roleZh: agentData.roleZh || agentData.role,
          avatar: agentData.avatar || null,
          templateId: template.id,
          parentId: null, // Will be updated in second pass
          managedAgentIds: [],
          workspaceFiles: workspaceFiles,
          config: {},
        },
      })

      agentSlugToIdMap.set(agentData.slug, agentProfile.id)
      console.log(
        `  ✅ Created agent: ${agentProfile.name} (${agentProfile.id})`
      )
    }

    // Second pass: update parent relations
    console.log('🎯 Updating agent hierarchy...')
    for (const agentData of generatedTemplate.agents) {
      if (agentData.parentSlug) {
        const agentId = agentSlugToIdMap.get(agentData.slug)
        const parentId = agentSlugToIdMap.get(agentData.parentSlug)

        if (agentId && parentId) {
          await this.prisma.agentProfile.update({
            where: { id: agentId },
            data: { parentId: parentId },
          })
          console.log(
            `  ✅ Set parent: ${agentData.slug} -> ${agentData.parentSlug}`
          )
        }
      }
    }

    console.log('\n\n')
    console.log('✅ Template generation completed successfully!')
    console.log(`Template: ${template.slug}`)
    console.log(`Total agents: ${generatedTemplate.agents.length}`)
  }
}
