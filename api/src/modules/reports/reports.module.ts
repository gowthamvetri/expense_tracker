import { Module } from '@nestjs/common';
import { EntriesModule } from '../entries/entries.module';
import { FamiliesModule } from '../families/families.module';
import { MembershipsModule } from '../memberships/memberships.module';
import { UsersModule } from '../users/users.module';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [EntriesModule, FamiliesModule, MembershipsModule, UsersModule],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
