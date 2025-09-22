import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';

import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PropertiesModule } from './properties/properties.module';
import { LotsModule } from './lots/lots.module';
import { WeighingsModule } from './weighings/weighings.module';
import { HealthModule } from './health/health.module';
import { FeedModule } from './feed/feed.module';
import { MovementsModule } from './movements/movements.module';
import { FinancesModule } from './finances/finances.module';
import { ReportsModule } from './reports/reports.module';
import { PrismaModule } from './common/prisma/prisma.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    PropertiesModule,
    LotsModule,
    WeighingsModule,
    HealthModule,
    FeedModule,
    MovementsModule,
    FinancesModule,
    ReportsModule
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard
    }
  ]
})
export class AppModule {}
