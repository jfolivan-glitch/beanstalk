
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly repository: Repository<Category>,
  ) {}

  async create(dto: CreateCategoryDto) {
    const existing = await this.repository.findOne({
      where: { name: dto.name },
    });

    if (existing) {
      throw new ConflictException('Category already exists');
    }

    return this.repository.save(this.repository.create(dto));
  }

  findAll() {
    return this.repository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number) {
    const category = await this.repository.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return category;
  }

  async update(id: number, dto: UpdateCategoryDto) {
    const category = await this.findOne(id);

    if (dto.name && dto.name !== category.name) {
      const existing = await this.repository.findOne({
        where: { name: dto.name },
      });

      if (existing) {
        throw new ConflictException('Category name already exists');
      }
    }

    Object.assign(category, dto);

    return this.repository.save(category);
  }

  async remove(id: number) {
    const category = await this.findOne(id);

    await this.repository.remove(category);

    return { message: 'Category deleted successfully' };
  }
}
