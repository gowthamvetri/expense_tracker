import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-request.interface';
import { formatUtcDateToYmd } from '../../common/utils/date.util';
import {
  createEntrySchema,
  EntriesService,
  updateEntrySchema,
} from './entries.service';

@Controller('entries')
export class EntriesController {
  constructor(private readonly entriesService: EntriesService) {}

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('familyId') familyId?: string,
  ) {
    const raw = await this.entriesService.list(user, familyId);
    const items = raw.map((e) => {
      const canManage =
        e.submittedBy.toLowerCase() === user.email.toLowerCase();
      return {
        id: e.id,
        familyId: familyId || 'default',
        type: e.type,
        title: e.title,
        amountMinor: e.amountMinor,
        currency: e.currency,
        category: e.category,
        expenseDate: (() => {
          if (!e.expenseDate) return '';
          if (/^\d{4}-\d{2}-\d{2}$/.test(e.expenseDate)) return e.expenseDate;
          const d = new Date(e.expenseDate);
          return Number.isNaN(d.getTime())
            ? e.expenseDate.slice(0, 10)
            : formatUtcDateToYmd(d);
        })(),
        paymentMethod: e.paymentMethod || undefined,
        notes: e.notes || undefined,
        createdBy: {
          id: e.submittedBy,
          name: e.userName || e.submittedBy,
          isActiveMember: true,
        },
        permissions: {
          canEdit: canManage,
          canDelete: canManage,
        },
        createdAt: e.submittedAt,
        updatedAt: e.updatedAt || e.submittedAt,
      };
    });
    return { items };
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
    @Query('familyId') familyId?: string,
  ) {
    const parsed = createEntrySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.entriesService.create(user, parsed.data, familyId);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: unknown,
    @Query('familyId') familyId?: string,
  ) {
    const parsed = updateEntrySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.entriesService.update(user, id, parsed.data, familyId);
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Query('familyId') familyId?: string,
  ) {
    return this.entriesService.remove(user, id, familyId);
  }
}
