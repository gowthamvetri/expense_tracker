import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentMembership } from '../../common/decorators/current-membership.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { FamilyRoles } from '../../common/decorators/family-roles.decorator';
import { ActiveMembership } from '../../common/interfaces/authenticated-request.interface';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { FamilyMemberGuard } from '../memberships/guards/family-member.guard';
import { FamilyRolesGuard } from '../memberships/guards/family-roles.guard';
import { CreateFamilyDto } from './dto/create-family.dto';
import { DeleteFamilyDto } from './dto/delete-family.dto';
import { UpdateFamilyDto } from './dto/update-family.dto';
import { FamiliesService, FamilySummaryShape } from './families.service';

@Controller('families')
export class FamiliesController {
  constructor(private readonly familiesService: FamiliesService) {}

  @Post()
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateFamilyDto,
  ): Promise<{ family: FamilySummaryShape }> {
    const family = await this.familiesService.createFamily(userId, dto);
    return { family };
  }

  @Get()
  async list(
    @CurrentUser('id') userId: string,
  ): Promise<{ items: FamilySummaryShape[] }> {
    const items = await this.familiesService.listMyFamilies(userId);
    return { items };
  }

  @UseGuards(FamilyMemberGuard, FamilyRolesGuard)
  @Get(':familyId')
  async getOne(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @CurrentMembership() membership: ActiveMembership,
  ): Promise<{ family: FamilySummaryShape }> {
    const family = await this.familiesService.getFamilyDetails(
      familyId,
      membership.role,
    );
    return { family };
  }

  @UseGuards(FamilyMemberGuard, FamilyRolesGuard)
  @FamilyRoles('owner')
  @Patch(':familyId')
  async update(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @CurrentMembership() membership: ActiveMembership,
    @Body() dto: UpdateFamilyDto,
  ): Promise<{ family: FamilySummaryShape }> {
    const family = await this.familiesService.updateFamily(
      familyId,
      membership.role,
      dto,
    );
    return { family };
  }

  @UseGuards(FamilyMemberGuard, FamilyRolesGuard)
  @FamilyRoles('owner')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':familyId')
  async remove(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @Body() dto: DeleteFamilyDto,
  ): Promise<void> {
    await this.familiesService.deleteFamily(familyId, dto.confirmName);
  }
}
