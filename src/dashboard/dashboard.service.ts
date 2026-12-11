
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Product } from '../products/entities/product.entity';
import { Customer } from '../customers/entities/customer.entity';
import { Order } from '../orders/entities/order.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,

    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
  ) {}

  async getSummary() {
    const [
      totalProducts,
      totalCustomers,
      totalOrders,
      pendingOrders,
      completedOrders,
      lowStockProducts,
      revenueResult,
    ] = await Promise.all([
      this.productRepository.count(),

      this.customerRepository.count(),

      this.orderRepository.count(),

      this.orderRepository.count({
        where: { status: 'pending' },
      }),

      this.orderRepository.count({
        where: { status: 'completed' },
      }),

      this.productRepository
        .createQueryBuilder('product')
        .where('product.stock <= :stock', { stock: 10 })
        .andWhere('product.isAvailable = :available', {
          available: true,
        })
        .getCount(),

      this.orderRepository
        .createQueryBuilder('orders')
        .select(
          'COALESCE(SUM(orders.totalAmount), 0)',
          'revenue',
        )
        .where('orders.status = :status', {
          status: 'completed',
        })
        .getRawOne(),
    ]);

    return {
      message: 'BEANSTALK dashboard statistics',
      totalProducts,
      totalCustomers,
      totalOrders,
      pendingOrders,
      completedOrders,
      lowStockProducts,
      totalRevenue: Number(revenueResult?.revenue ?? 0),
    };
  }

  async getRecentOrders() {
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
      take: 10,
    });
  }

  async getLowStockProducts() {
    return this.productRepository
      .createQueryBuilder('product')
      .where('product.stock <= :stock', { stock: 10 })
      .andWhere('product.isAvailable = :available', {
        available: true,
      })
      .orderBy('product.stock', 'ASC')
      .getMany();
  }
}
