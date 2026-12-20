import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-request.interface';
import { SkipEnvelope } from '../../common/decorators/skip-envelope.decorator';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { FamilyMemberGuard } from '../memberships/guards/family-member.guard';
import { ExportQueryDto } from './dto/export-query.dto';
import { MonthlyDaysQueryDto } from './dto/monthly-days-query.dto';
import { ReportsService } from './reports.service';

@Controller('families/:familyId/reports')
@UseGuards(FamilyMemberGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('monthly')
  async getMonthsList(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const items = await this.reportsService.getMonthsList(familyId, user);
    return { items };
  }

  @Get('monthly/:year/:month/summary')
  async getMonthlySummary(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @Param('year') year: string,
    @Param('month') month: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reportsService.getMonthlySummary(familyId, year, month, user);
  }

  @Get('monthly/:year/:month/days')
  async getMonthlyDays(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @Param('year') year: string,
    @Param('month') month: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: MonthlyDaysQueryDto,
  ) {
    return this.reportsService.getMonthlyDays(
      familyId,
      year,
      month,
      user,
      query,
    );
  }

  @SkipEnvelope()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Get('export')
  async exportReport(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ExportQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    await this.reportsService.exportMonth(
      familyId,
      query.month,
      query.format,
      user,
      res,
    );
  }
}
