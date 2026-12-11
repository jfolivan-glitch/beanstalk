
import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Get,
  BadRequestException,
} from '@nestjs/common';

import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  // REGISTER
  @Post('register')
  async register(
    @Body()
    body: {
      username: string;
      password: string;
    },
  ) {
    if (
      !body ||
      typeof body.username !== 'string' ||
      typeof body.password !== 'string'
    ) {
      throw new BadRequestException(
        'Username and password are required.',
      );
    }

    if (!body.username.trim() || !body.password) {
      throw new BadRequestException(
        'Username and password cannot be empty.',
      );
    }

    if (body.password.length < 6) {
      throw new BadRequestException(
        'Password must contain at least 6 characters.',
      );
    }

    return this.authService.register(
      body.username,
      body.password,
    );
  }

  // LOGIN
  @Post('login')
  async login(
    @Body()
    body: {
      username: string;
      password: string;
    },
  ) {
    if (
      !body ||
      typeof body.username !== 'string' ||
      typeof body.password !== 'string'
    ) {
      throw new BadRequestException(
        'Username and password are required.',
      );
    }

    if (!body.username.trim() || !body.password) {
      throw new BadRequestException(
        'Username and password cannot be empty.',
      );
    }

    return this.authService.login(
      body.username,
      body.password,
    );
  }

  // PROFILE
  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async profile(@Request() req: any) {
    return req.user;
  }
}
