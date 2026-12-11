
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { Customer } from '../customers/entities/customer.entity';
import { Product } from '../products/entities/product.entity';

import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,

    private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateOrderDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Order must contain items');
    }

    if (!Number.isInteger(dto.customerId) || dto.customerId <= 0) {
      throw new BadRequestException('Invalid customer ID');
    }

    return this.dataSource.transaction(async (manager) => {
      const customerRepo = manager.getRepository(Customer);
      const productRepo = manager.getRepository(Product);
      const orderRepo = manager.getRepository(Order);
      const itemRepo = manager.getRepository(OrderItem);

      const customer = await customerRepo.findOne({
        where: {
          id: dto.customerId,
          isActive: true,
        },
      });

      if (!customer) {
        throw new NotFoundException('Customer not found or inactive');
      }

      let totalAmount = 0;
      const orderItems: OrderItem[] = [];

      for (const item of dto.items) {
        if (
          !Number.isInteger(item.productId) ||
          item.productId <= 0 ||
          !Number.isInteger(item.quantity) ||
          item.quantity <= 0
        ) {
          throw new BadRequestException('Invalid product ID or quantity');
        }

        const product = await productRepo.findOne({
          where: { id: item.productId },
          lock: { mode: 'pessimistic_write' },
        });

        if (!product) {
          throw new NotFoundException(
            `Product ${item.productId} not found`,
          );
        }

        if (!product.isAvailable) {
          throw new BadRequestException(
            `${product.name} is not available`,
          );
        }

        if (product.stock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for ${product.name}`,
          );
        }

        const unitPrice = Number(product.price);
        const subtotal = unitPrice * item.quantity;

        totalAmount += subtotal;

        product.stock -= item.quantity;

        await productRepo.save(product);

        const orderItem = itemRepo.create({
          product,
          quantity: item.quantity,
          unitPrice,
          subtotal,
        });

        orderItems.push(orderItem);
      }

      const order = orderRepo.create({
        customer,
        totalAmount,
        status: 'pending',
        items: orderItems,
      });

      const savedOrder = await orderRepo.save(order);

      return orderRepo.findOne({
        where: { id: savedOrder.id },
        relations: {
          customer: true,
          items: {
            product: true,
          },
        },
      });
    });
  }

  findAll() {
    return this.orderRepository.find({
      relations: {
        customer: true,
        items: {
          product: true,
        },
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findOne(id: number) {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: {
        customer: true,
        items: {
          product: true,
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async updateStatus(
    id: number,
    dto: UpdateOrderStatusDto,
  ) {
    const allowedStatuses = [
      'pending',
      'processing',
      'completed',
      'cancelled',
    ];

    if (!allowedStatuses.includes(dto.status)) {
      throw new BadRequestException('Invalid order status');
    }

    return this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(Order);
      const productRepo = manager.getRepository(Product);

      const order = await orderRepo.findOne({
        where: { id },
        relations: {
          customer: true,
          items: {
            product: true,
          },
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      if (order.status === 'cancelled') {
        throw new BadRequestException(
          'Cancelled orders cannot be updated',
        );
      }

      if (
        order.status === 'completed' &&
        dto.status !== 'completed'
      ) {
        throw new BadRequestException(
          'Completed orders cannot be changed',
        );
      }

      if (dto.status === 'cancelled') {
        for (const item of order.items) {
          const product = await productRepo.findOne({
            where: { id: item.product.id },
            lock: { mode: 'pessimistic_write' },
          });

          if (product) {
            product.stock += item.quantity;
            await productRepo.save(product);
          }
        }
      }

      order.status = dto.status;

      await orderRepo.save(order);

      return orderRepo.findOne({
        where: { id },
        relations: {
          customer: true,
          items: {
            product: true,
          },
        },
      });
    });
  }

  async remove(id: number) {
    return this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(Order);
      const productRepo = manager.getRepository(Product);

      const order = await orderRepo.findOne({
        where: { id },
        relations: {
          items: {
            product: true,
          },
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      if (order.status === 'completed') {
        throw new BadRequestException(
          'Completed orders cannot be deleted',
        );
      }

      if (order.status !== 'cancelled') {
        for (const item of order.items) {
          const product = await productRepo.findOne({
            where: { id: item.product.id },
            lock: { mode: 'pessimistic_write' },
          });

          if (product) {
            product.stock += item.quantity;
            await productRepo.save(product);
          }
        }
      }

      await orderRepo.remove(order);

      return {
        message: 'Order deleted successfully',
      };
    });
  }
}
