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
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { FamilyRoles } from '../../common/decorators/family-roles.decorator';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { FamilySummaryShape } from '../families/families.service';
import { FamilyMemberGuard } from '../memberships/guards/family-member.guard';
import { FamilyRolesGuard } from '../memberships/guards/family-roles.guard';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { JoinFamilyDto } from './dto/join-family.dto';
import {
  InvitationListItem,
  InvitationsService,
} from './invitations.service';

@Controller('families')
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('join')
  async join(
    @CurrentUser('id') userId: string,
    @Body() dto: JoinFamilyDto,
  ): Promise<{ family: FamilySummaryShape }> {
    const family = await this.invitationsService.joinFamily(userId, dto.code);
    return { family };
  }

  @UseGuards(FamilyMemberGuard, FamilyRolesGuard)
  @FamilyRoles('owner')
  @Post(':familyId/invitations')
  async create(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateInvitationDto,
  ) {
    return this.invitationsService.createInvitation(familyId, userId, dto);
  }

  @UseGuards(FamilyMemberGuard, FamilyRolesGuard)
  @FamilyRoles('owner')
  @Get(':familyId/invitations')
  async list(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
  ): Promise<{ items: InvitationListItem[] }> {
    const items = await this.invitationsService.listInvitations(familyId);
    return { items };
  }

  @UseGuards(FamilyMemberGuard, FamilyRolesGuard)
  @FamilyRoles('owner')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':familyId/invitations/:invitationId')
  async revoke(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @Param('invitationId', ParseObjectIdPipe) invitationId: string,
  ): Promise<void> {
    await this.invitationsService.revokeInvitation(familyId, invitationId);
  }
}
