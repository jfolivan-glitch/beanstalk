
import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';

import * as mysql from 'mysql2/promise';
import * as dotenv from 'dotenv';

import { readFileSync } from 'fs';
import { join } from 'path';

dotenv.config();

@Injectable()
export class DatabaseService
  implements OnModuleInit, OnModuleDestroy
{
  pool: mysql.Pool;

  async onModuleInit() {
    this.pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),

      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,

      // SECURE MYSQL SSL CONNECTION
      ssl: {
        ca: readFileSync(
          join(process.cwd(), 'certs', 'ca.pem'),
          'utf8',
        ),
        rejectUnauthorized: true,
      },

      connectionLimit: 10,
      waitForConnections: true,
      queueLimit: 0,
      connectTimeout: 30000,
    });

    // TEST DATABASE CONNECTION
    const connection = await this.pool.getConnection();

    try {
      await connection.query('SELECT 1');
      console.log('MySQL Database Connected Successfully!');
    } finally {
      connection.release();
    }
  }

  // GET MYSQL POOL
  getPool(): mysql.Pool {
    return this.pool;
  }

  // EXECUTE SQL QUERY
  async query(sql: string, params: any[] = []) {
    const [results] = await this.pool.execute(sql, params);
    return results;
  }

  // CLOSE DATABASE CONNECTION
  async onModuleDestroy() {
    if (this.pool) {
      await this.pool.end();
      console.log('MySQL Database Connection Closed');
    }
  }
}
