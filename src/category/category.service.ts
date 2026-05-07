import { Injectable } from '@nestjs/common'
import { Category } from '@/generated/prisma/client'
import { PrismaService } from '@/common/prisma/prisma.service'

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Category[]> {
    return this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    })
  }

  async findByCode(code: string): Promise<Category | null> {
    return this.prisma.category.findUnique({
      where: { code },
    })
  }

  async create(data: {
    code: string
    name: string
    nameZh: string
    icon?: string
    sortOrder?: number
  }): Promise<Category> {
    return this.prisma.category.create({
      data: {
        ...data,
        isActive: true,
      },
    })
  }

  async update(
    code: string,
    data: {
      name?: string
      nameZh?: string
      icon?: string
      sortOrder?: number
      isActive?: boolean
    }
  ): Promise<Category> {
    return this.prisma.category.update({
      where: { code },
      data,
    })
  }

  async delete(code: string): Promise<Category> {
    return this.prisma.category.delete({
      where: { code },
    })
  }
}
