
import {
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import * as mysql from 'mysql2/promise';
import { Pool } from 'mysql2/promise';
import { readFileSync } from 'fs';
import { join } from 'path';

@Injectable()
export class DatabaseService
  implements OnModuleInit, OnModuleDestroy
{
  private pool: Pool;

  async onModuleInit() {
    this.pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,

      ssl: {
        ca: readFileSync(
          join(process.cwd(), 'certs', 'ca.pem'),
          'utf8',
        ),
        rejectUnauthorized: true,
      },

      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 30000,
    });

    await this.pool.query('SELECT 1');

    console.log('MySQL Database Connected Successfully!');
  }

  getPool(): Pool {
    return this.pool;
  }

  async query(sql: string, params: any[] = []) {
    const [results] = await this.pool.execute(sql, params);
    return results;
  }

  async onModuleDestroy() {
    if (this.pool) {
      await this.pool.end();
      console.log('MySQL Database Connection Closed');
    }
  }
}
