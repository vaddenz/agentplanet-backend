import * as bcrypt from 'bcrypt'
import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, TemplateStatus } from '@/generated/prisma/client' // DO NOT USE @prisma/client
import { Pool } from 'pg'
import { GENERATE_TEMPLATE_PROMPT } from './prompt'

const env = process.env.NODE_ENV || 'production'
const connectionString = process.env.DATABASE_URL

const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)

const prisma = new PrismaClient({ adapter })

// Helper function to create a new user with basic info
async function createUser(email: string, name: string, avatarSeed: string) {
  const salt = await bcrypt.genSalt()
  const passwordHash = await bcrypt.hash('password', salt)

  return await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name,
      passwordHash,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${avatarSeed}`,
    },
  })
}

// 1. Create new user with no data (for empty state demo)
async function createNewUserNoData() {
  console.log('\n--- Creating New User with No Data ---')

  const user = await createUser('newuser@example.com', 'New User', 'NewUser')
  console.log(`Created user: ${user.name} (${user.id})`)

  // User is created but no additional data is added
  console.log('Created empty user for demo purposes')

  return user
}

// 2. Create new user with basic data (demo with data)
async function createNewUserWithData() {
  console.log('\n--- Creating New User with Basic Data ---')

  const user = await createUser('demouser@example.com', 'Demo User', 'DemoUser')
  console.log(`Created user: ${user.name} (${user.id})`)

  return user
}

// 3. Create experienced user with extensive data
async function createExperiencedUser() {
  console.log('\n--- Creating Experienced User with Extensive Data ---')

  const user = await createUser(
    'experienced@example.com',
    'Experienced Learner',
    'ExperiencedUser'
  )
  console.log(`Created user: ${user.name} (${user.id})`)

  return user
}

async function seedCategories() {
  console.log('\n--- Seeding Categories ---')

  const categories = await Promise.all([
    prisma.category.upsert({
      where: { code: 'content-creation' },
      update: {},
      create: {
        code: 'content-creation',
        name: 'Content Creation',
        nameZh: '内容创作',
        icon: 'Edit3',
        sortOrder: 1,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'e-commerce' },
      update: {},
      create: {
        code: 'e-commerce',
        name: 'E-Commerce',
        nameZh: '电商运营',
        icon: 'ShoppingCart',
        sortOrder: 2,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'customer-service' },
      update: {},
      create: {
        code: 'customer-service',
        name: 'Customer Service',
        nameZh: '客服支持',
        icon: 'Headphones',
        sortOrder: 3,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'marketing' },
      update: {},
      create: {
        code: 'marketing',
        name: 'Marketing',
        nameZh: '市场营销',
        icon: 'Megaphone',
        sortOrder: 4,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'sales' },
      update: {},
      create: {
        code: 'sales',
        name: 'Sales',
        nameZh: '销售管理',
        icon: 'TrendingUp',
        sortOrder: 5,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'data-analysis' },
      update: {},
      create: {
        code: 'data-analysis',
        name: 'Data Analysis',
        nameZh: '数据分析',
        icon: 'BarChart3',
        sortOrder: 6,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'project-management' },
      update: {},
      create: {
        code: 'project-management',
        name: 'Project Management',
        nameZh: '项目管理',
        icon: 'Briefcase',
        sortOrder: 7,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'human-resources' },
      update: {},
      create: {
        code: 'human-resources',
        name: 'Human Resources',
        nameZh: '人力资源',
        icon: 'Users',
        sortOrder: 8,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'finance' },
      update: {},
      create: {
        code: 'finance',
        name: 'Finance',
        nameZh: '财务管理',
        icon: 'DollarSign',
        sortOrder: 9,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'design' },
      update: {},
      create: {
        code: 'design',
        name: 'Design',
        nameZh: '设计创意',
        icon: 'Palette',
        sortOrder: 10,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'development' },
      update: {},
      create: {
        code: 'development',
        name: 'Development',
        nameZh: '技术开发',
        icon: 'Code',
        sortOrder: 11,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'operations' },
      update: {},
      create: {
        code: 'operations',
        name: 'Operations',
        nameZh: '运营管理',
        icon: 'Settings',
        sortOrder: 12,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'education' },
      update: {},
      create: {
        code: 'education',
        name: 'Education',
        nameZh: '教育培训',
        icon: 'GraduationCap',
        sortOrder: 13,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'healthcare' },
      update: {},
      create: {
        code: 'healthcare',
        name: 'Healthcare',
        nameZh: '医疗健康',
        icon: 'Heart',
        sortOrder: 14,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { code: 'legal' },
      update: {},
      create: {
        code: 'legal',
        name: 'Legal',
        nameZh: '法律服务',
        icon: 'Scale',
        sortOrder: 15,
        isActive: true,
      },
    }),
  ])

  console.log('Created categories:', categories.map((c) => c.code).join(', '))
  return categories
}

// Agent Configuration Prototypes
const AGENT_CONFIGS = {
  'content-strategist': {
    name: 'Content Strategist',
    description: '负责选题策划和内容策略制定',
    config: {
      modelPrimary: 'anthropic/claude-sonnet-4',
      temperature: 0.8,
      toolPolicy: ['search', 'analyze'],
      sandboxMode: 'non-main',
    },
  },
  copywriter: {
    name: 'Copywriter',
    description: '负责撰写吸引人的文案内容',
    config: {
      modelPrimary: 'anthropic/claude-sonnet-4',
      temperature: 0.7,
      toolPolicy: ['write', 'edit'],
      sandboxMode: 'non-main',
    },
  },
  'visual-advisor': {
    name: 'Visual Advisor',
    description: '负责配图建议和视觉风格指导',
    config: {
      modelPrimary: 'anthropic/claude-sonnet-4',
      temperature: 0.6,
      toolPolicy: ['image_gen'],
      sandboxMode: 'non-main',
    },
  },
  'product-selector': {
    name: 'Product Selector',
    description: '负责选品分析和市场趋势判断',
    config: {
      modelPrimary: 'anthropic/claude-sonnet-4',
      temperature: 0.7,
      toolPolicy: ['search', 'analyze'],
      sandboxMode: 'non-main',
    },
  },
  'customer-service-rep': {
    name: 'Customer Service Rep',
    description: '负责售前咨询和客户服务',
    config: {
      modelPrimary: 'anthropic/claude-sonnet-4',
      temperature: 0.6,
      toolPolicy: ['search'],
      sandboxMode: 'non-main',
    },
  },
  'data-analyst': {
    name: 'Data Analyst',
    description: '负责数据分析和运营优化建议',
    config: {
      modelPrimary: 'anthropic/claude-opus-4',
      temperature: 0.4,
      toolPolicy: ['analyze', 'calculate'],
      sandboxMode: 'non-main',
    },
  },
}

async function seedTemplates() {
  console.log('\n--- Seeding Templates ---')

  // Template 1: 小红书内容团队（免费）
  const xiaohongshuTemplate = await prisma.template.upsert({
    where: { slug: 'xiaohongshu-content-team' },
    update: {},
    create: {
      slug: 'xiaohongshu-content-team',
      name: 'Xiaohongshu Content Team',
      nameZh: '小红书内容创作团队',
      description: 'A content creation team designed for Xiaohongshu, including a strategist, copywriter, and visual advisor to quickly produce viral content.',
      descriptionZh: '专为小红书平台设计的内容创作团队，包含选题策划、文案撰写、配图建议三个核心角色，帮助快速产出爆款内容。',
      category: 'content-creation',
      thumbnail: 'https://example.com/thumbnails/xiaohongshu.png',
      status: TemplateStatus.PUBLISHED,
      teamConfig: {
        platform: 'xiaohongshu',
        contentType: 'lifestyle',
      },
    },
  })

  // Clear existing agents for this template to avoid duplicates/orphans
  // Note: 'templateId' is from new schema. Linter may complain if client is not generated.
  await prisma.agentProfile.deleteMany({
    where: { templateId: xiaohongshuTemplate.id },
  })

  // Create Agents for Xiaohongshu Template
  // 1. Strategist
  const xhsStrategist = await prisma.agentProfile.create({
    data: {
      template: { connect: { id: xiaohongshuTemplate.id } },
      slug: 'xiaohongshu-strategist',
      name: 'Strategist',
      nameZh: '策划师',
      role: 'Strategist',
      roleZh: '选题策划师',
      description: 'Responsible for discovering popular topics and planning content on Xiaohongshu.',
      descriptionZh: '负责小红书热门选题挖掘和内容规划',
      workspaceFiles: [],
      managedAgentIds: [],
      config: {
        ...AGENT_CONFIGS['content-strategist'].config,
      },
    },
  })

  // 2. Copywriter
  const xhsCopywriter = await prisma.agentProfile.create({
    data: {
      template: { connect: { id: xiaohongshuTemplate.id } },
      slug: 'xiaohongshu-copywriter',
      name: 'Copywriter',
      nameZh: '文案',
      role: 'Copywriter',
      roleZh: '文案撰写师',
      description: 'Responsible for writing Xiaohongshu-style promotional copy.',
      descriptionZh: '负责撰写小红书风格的种草文案',
      parent: { connect: { id: xhsStrategist.id } },
      workspaceFiles: [],
      managedAgentIds: [],
      config: {
        ...AGENT_CONFIGS['copywriter'].config,
      },
    },
  })

  // 3. Visual Advisor
  await prisma.agentProfile.create({
    data: {
      template: { connect: { id: xiaohongshuTemplate.id } },
      slug: 'xiaohongshu-visual',
      name: 'Visual Advisor',
      nameZh: '视觉顾问',
      role: 'Visual Advisor',
      roleZh: '配图顾问',
      description: 'Responsible for Xiaohongshu cover and image suggestions.',
      descriptionZh: '负责小红书封面和配图建议',
      parent: { connect: { id: xhsCopywriter.id } },
      workspaceFiles: [],
      managedAgentIds: [],
      config: AGENT_CONFIGS['visual-advisor'].config,
    },
  })

  console.log('Created template: xiaohongshu-content-team')

  // Template 2: 电商运营团队（免费）
  const ecommerceTemplate = await prisma.template.upsert({
    where: { slug: 'ecommerce-full-team' },
    update: {},
    create: {
      slug: 'ecommerce-full-team',
      name: 'E-commerce Full Team',
      nameZh: '完整电商运营团队',
      description: 'A complete e-commerce operations team including product selection, customer service, and data analysis, suitable for small and medium sellers.',
      descriptionZh: '包含选品、客服、数据分析的完整电商运营团队，适合中小电商卖家快速搭建专业运营体系。',
      category: 'e-commerce',
      thumbnail: 'https://example.com/thumbnails/ecommerce.png',
      status: TemplateStatus.PUBLISHED,
      teamConfig: {
        platform: 'general',
        businessType: 'ecommerce',
      },
    },
  })

  await prisma.agentProfile.deleteMany({
    where: { templateId: ecommerceTemplate.id },
  })

  // 1. Product Selector
  const ecSelector = await prisma.agentProfile.create({
    data: {
      template: { connect: { id: ecommerceTemplate.id } },
      slug: 'ecommerce-selector',
      name: 'Product Selector',
      nameZh: '选品专家',
      role: 'Product Selector',
      roleZh: '选品专家',
      description: 'Responsible for market analysis and product selection decisions.',
      descriptionZh: '负责市场分析和选品决策',
      workspaceFiles: [],
      managedAgentIds: [],
      config: {
        ...AGENT_CONFIGS['product-selector'].config,
      },
    },
  })

  // 2. Customer Service
  const ecService = await prisma.agentProfile.create({
    data: {
      template: { connect: { id: ecommerceTemplate.id } },
      slug: 'ecommerce-service',
      name: 'Customer Service',
      nameZh: '客服',
      role: 'Customer Service Rep',
      roleZh: '客服专员',
      description: 'Responsible for pre-sales consultation and customer retention.',
      descriptionZh: '负责售前咨询和客户维护',
      parent: { connect: { id: ecSelector.id } },
      workspaceFiles: [],
      managedAgentIds: [],
      config: {
        ...AGENT_CONFIGS['customer-service-rep'].config,
      },
    },
  })

  // 3. Data Analyst
  await prisma.agentProfile.create({
    data: {
      template: { connect: { id: ecommerceTemplate.id } },
      slug: 'ecommerce-analyst',
      name: 'Data Analyst',
      nameZh: '数据分析师',
      role: 'Data Analyst',
      roleZh: '数据分析师',
      description: 'Responsible for operational data analysis and optimization suggestions.',
      descriptionZh: '负责运营数据分析和优化建议',
      parent: { connect: { id: ecService.id } },
      workspaceFiles: [],
      managedAgentIds: [],
      config: AGENT_CONFIGS['data-analyst'].config,
    },
  })

  console.log('Created template: ecommerce-full-team')

  // Template 3: 基础客服团队（免费）
  const csTemplate = await prisma.template.upsert({
    where: { slug: 'basic-customer-service' },
    update: {},
    create: {
      slug: 'basic-customer-service',
      name: 'Basic Customer Service',
      nameZh: '基础客服团队',
      description: 'A lightweight customer service solution suitable for startups, providing professional customer consultation.',
      descriptionZh: '适合初创企业的轻量级客服解决方案，提供专业的客户咨询服务。',
      category: 'customer-service',
      thumbnail: 'https://example.com/thumbnails/customer-service.png',
      status: TemplateStatus.PUBLISHED,
      teamConfig: {
        platform: 'general',
        businessType: 'service',
      },
    },
  })

  await prisma.agentProfile.deleteMany({
    where: { templateId: csTemplate.id },
  })

  await prisma.agentProfile.create({
    data: {
      template: { connect: { id: csTemplate.id } },
      slug: 'basic-cs-rep',
      name: 'Customer Service',
      nameZh: '客服',
      role: 'Customer Service Rep',
      roleZh: '客服专员',
      description: 'Responsible for customer consultation and answering questions.',
      descriptionZh: '负责客户咨询和问题解答',
      workspaceFiles: [],
      managedAgentIds: [],
      config: AGENT_CONFIGS['customer-service-rep'].config,
    },
  })

  console.log('Created template: basic-customer-service')
}

async function seedPrompts() {
  console.log('\n--- Seeding Prompts ---')

  // Check if a prompt with this key already exists
  const existingPrompt = await prisma.prompt.findFirst({
    where: { key: 'generate-template' }
  })

  let generateTemplatePrompt

  if (existingPrompt) {
    // Update existing prompt
    generateTemplatePrompt = await prisma.prompt.update({
      where: { id: existingPrompt.id },
      data: {
        content: GENERATE_TEMPLATE_PROMPT,
      },
    })
    console.log(`Updated prompt: ${generateTemplatePrompt.key} (version ${generateTemplatePrompt.version})`)
  } else {
    // Create new prompt
    generateTemplatePrompt = await prisma.prompt.create({
      data: {
        key: 'generate-template',
        version: 1,
        content: GENERATE_TEMPLATE_PROMPT,
      },
    })
    console.log(`Created prompt: ${generateTemplatePrompt.key} (version ${generateTemplatePrompt.version})`)
  }
}

async function main() {
  console.log(`Database: [${connectionString}]`)
  console.log(`Environment: [${env}]`)
  console.log('Start seeding ...')

  try {
    // Production environment: only seed categories
    if (env === 'production') {
      console.log('\n🎯 Production mode: Seeding categories only...')
      
      // Create categories only
      await seedCategories()
      // Create prompts
      await seedPrompts()
      
      console.log('\n✅ Production seeding completed successfully!')
      console.log(
        '\nCreated categories: content-creation, e-commerce, customer-service, marketing, sales, data-analysis, project-management, human-resources, finance, design, development, operations, education, healthcare, legal'
      )
      console.log('\n⚠️  Users and templates were NOT created in production environment')
    } 
    // Development/Other environments: seed everything
    else {
      console.log('\n🎯 Development mode: Seeding all data...')
      
      // Create all types of users
      await createNewUserNoData()
      await createNewUserWithData()
      await createExperiencedUser()

      // Create categories and templates (which now include agents)
      await seedCategories()
      await seedTemplates()
      // Create prompts
      await seedPrompts()

      console.log('\n✅ Development seeding completed successfully!')
      console.log('\nCreated users:')
      console.log('- newuser@example.com (empty user for demo)')
      console.log('- demouser@example.com (user with basic data)')
      console.log('- experienced@example.com (user with extensive data)')
      console.log(
        '\nCreated categories: content-creation, e-commerce, customer-service, marketing, sales, data-analysis, project-management, human-resources, finance, design, development, operations, education, healthcare, legal'
      )
      console.log(
        'Created templates: xiaohongshu-content-team, ecommerce-full-team, basic-customer-service'
      )
    }
  } catch (error) {
    console.error('\n❌ Error during seeding:', error)
    throw error
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
