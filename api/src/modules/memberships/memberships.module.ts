import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module';
import { FamilyMemberGuard } from './guards/family-member.guard';
import { FamilyRolesGuard } from './guards/family-roles.guard';
import { MembershipsController } from './memberships.controller';
import { MembershipsService } from './memberships.service';
import {
  FamilyMembership,
  FamilyMembershipSchema,
} from './schemas/family-membership.schema';

@Module({
  imports: [
    UsersModule,
    MongooseModule.forFeature([
      { name: FamilyMembership.name, schema: FamilyMembershipSchema },
    ]),
  ],
  controllers: [MembershipsController],
  providers: [MembershipsService, FamilyMemberGuard, FamilyRolesGuard],
  exports: [MembershipsService, FamilyMemberGuard, FamilyRolesGuard],
})
export class MembershipsModule {}
