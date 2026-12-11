
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Customer } from './entities/customer.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private readonly repository: Repository<Customer>,
  ) {}

  async create(dto: CreateCustomerDto) {
    if (dto.email) {
      const existing = await this.repository.findOne({
        where: { email: dto.email },
      });

      if (existing) {
        throw new ConflictException('Email already exists');
      }
    }

    const customer = this.repository.create(dto);

    return this.repository.save(customer);
  }

  findAll() {
    return this.repository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number) {
    const customer = await this.repository.findOne({
      where: { id },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return customer;
  }

  async update(id: number, dto: UpdateCustomerDto) {
    const customer = await this.findOne(id);

    if (dto.email && dto.email !== customer.email) {
      const existing = await this.repository.findOne({
        where: { email: dto.email },
      });

      if (existing) {
        throw new ConflictException('Email already exists');
      }
    }

    Object.assign(customer, dto);

    return this.repository.save(customer);
  }

  async remove(id: number) {
    const customer = await this.findOne(id);

    await this.repository.remove(customer);

    return { message: 'Customer deleted successfully' };
  }
}
