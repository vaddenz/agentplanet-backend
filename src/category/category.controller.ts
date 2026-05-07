import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common'
import { CategoryService } from './category.service'
import { Category } from '@/generated/prisma/client'

@Controller('categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Get()
  async findAll(): Promise<Category[]> {
    return this.categoryService.findAll()
  }

  @Get(':code')
  async findByCode(@Param('code') code: string): Promise<Category | null> {
    return this.categoryService.findByCode(code)
  }

  // @Post()
  // async create(
  //   @Body()
  //   data: {
  //     code: string
  //     name: string
  //     nameZh: string
  //     icon?: string
  //     sortOrder?: number
  //   }
  // ): Promise<Category> {
  //   return this.categoryService.create(data)
  // }

  // @Put(':code')
  // async update(
  //   @Param('code') code: string,
  //   @Body()
  //   data: {
  //     name?: string
  //     nameZh?: string
  //     icon?: string
  //     sortOrder?: number
  //     isActive?: boolean
  //   }
  // ): Promise<Category> {
  //   return this.categoryService.update(code, data)
  // }

  // @Delete(':code')
  // async delete(@Param('code') code: string): Promise<Category> {
  //   return this.categoryService.delete(code)
  // }
}
