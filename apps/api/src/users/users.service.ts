import { Injectable, NotFoundException } from '@nestjs/common';
import { User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

import { PrismaService } from '../common/prisma/prisma.service';

interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(payload: CreateUserPayload): Promise<User> {
    const passwordHash = await bcrypt.hash(payload.password, 10);
    return this.prisma.user.create({
      data: {
        name: payload.name,
        email: payload.email,
        passwordHash
      }
    });
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        properties: {
          include: {
            lots: true,
            finances: true
          }
        }
      }
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const properties = user.properties.map((property) => {
      const totalHeadcount = property.lots.reduce((acc, lot) => acc + lot.headcount, 0);
      return {
        id: property.id,
        name: property.name,
        city: property.city,
        state: property.state,
        areaHa: property.areaHa,
        headcount: totalHeadcount,
        lotCount: property.lots.length
      };
    });

    const totalHeadcount = properties.reduce((acc, property) => acc + property.headcount, 0);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      properties,
      summary: {
        propertyCount: properties.length,
        totalHeadcount
      }
    };
  }
}
