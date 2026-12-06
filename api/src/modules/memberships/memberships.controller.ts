import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { FamilyRoles } from '../../common/decorators/family-roles.decorator';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { TransferOwnershipDto } from './dto/transfer-ownership.dto';
import { FamilyMemberGuard } from './guards/family-member.guard';
import { FamilyRolesGuard } from './guards/family-roles.guard';
import { MemberItemShape, MembershipsService } from './memberships.service';

@Controller('families/:familyId')
@UseGuards(FamilyMemberGuard, FamilyRolesGuard)
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  @Get('members')
  async listMembers(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
  ): Promise<{ items: MemberItemShape[] }> {
    const items = await this.membershipsService.listMembers(familyId);
    return { items };
  }

  @FamilyRoles('owner')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('members/:userId')
  async removeMember(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @Param('userId', ParseObjectIdPipe) targetUserId: string,
    @CurrentUser('id') actorUserId: string,
  ): Promise<void> {
    await this.membershipsService.removeMember(
      familyId,
      actorUserId,
      targetUserId,
    );
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('leave')
  async leaveFamily(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @CurrentUser('id') userId: string,
  ): Promise<void> {
    await this.membershipsService.leaveFamily(familyId, userId);
  }

  @FamilyRoles('owner')
  @HttpCode(HttpStatus.OK)
  @Post('transfer-ownership')
  async transferOwnership(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @CurrentUser('id') actorUserId: string,
    @Body() dto: TransferOwnershipDto,
  ): Promise<{ members: MemberItemShape[] }> {
    const members = await this.membershipsService.transferOwnership(
      familyId,
      actorUserId,
      dto.userId,
    );
    return { members };
  }
}
