import { randomUUID } from 'node:crypto';
import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import { AuthenticatedUser } from '../../common/interfaces/authenticated-request.interface';
import { FamiliesService } from '../families/families.service';

export const createEntrySchema = z.object({
  type: z.enum(['expense', 'income']).default('expense'),
  title: z.string().trim().min(1).max(120),
  amountMinor: z.number().int().positive().max(1_000_000_000),
  category: z.string().trim().min(1).max(60),
  expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  paymentMethod: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const updateEntrySchema = createEntrySchema.partial();

export type CreateEntryDto = z.infer<typeof createEntrySchema>;
export type UpdateEntryDto = z.infer<typeof updateEntrySchema>;

export interface SheetEntry {
  id: string;
  submittedAt: string;
  submittedBy: string;
  userName: string;
  type: 'expense' | 'income';
  title: string;
  amountMinor: number;
  currency: 'INR';
  category: string;
  expenseDate: string;
  paymentMethod?: string;
  notes?: string;
  updatedAt: string;
}

@Injectable()
export class EntriesService {
  private readonly memoryEntries: SheetEntry[] = [];

  constructor(
    private readonly configService: ConfigService,
    private readonly familiesService: FamiliesService,
  ) {}

  private async getSheetsConfig(
    familyId?: string,
  ): Promise<{ scriptUrl?: string; secret?: string }> {
    if (familyId && familyId !== 'default') {
      const family = await this.familiesService.findById(familyId);
      if (family?.googleScriptUrl && family?.googleSheetsSecret) {
        return {
          scriptUrl: family.googleScriptUrl.trim(),
          secret: family.googleSheetsSecret.trim(),
        };
      }
    }
    return {
      scriptUrl: this.configService.get<string>('GOOGLE_SCRIPT_URL')?.trim(),
      secret: this.configService.get<string>('GOOGLE_SHEETS_SECRET')?.trim(),
    };
  }

  private async postToSheets<T>(
    scriptUrl: string,
    secret: string,
    body: Record<string, unknown>,
  ): Promise<T> {
    const response = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ secret, ...body }),
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new InternalServerErrorException(
        `Google Apps Script HTTP ${response.status}`,
      );
    }

    const data = (await response.json()) as {
      success?: boolean;
      message?: string;
    } & T;

    if (!data.success) {
      const msg = data.message || 'Google Sheets request failed';
      if (msg === 'Forbidden') throw new ForbiddenException(msg);
      if (msg === 'Entry not found') throw new NotFoundException(msg);
      throw new InternalServerErrorException(msg);
    }

    return data;
  }

  async list(
    user: AuthenticatedUser,
    familyId?: string,
  ): Promise<SheetEntry[]> {
    const { scriptUrl, secret } = await this.getSheetsConfig(familyId);
    if (scriptUrl && secret) {
      const data = await this.postToSheets<{ entries: SheetEntry[] }>(
        scriptUrl,
        secret,
        {
          action: 'list',
          requesterEmail: user.email,
          isAdmin: false,
        },
      );
      return data.entries ?? [];
    }

    return this.memoryEntries.filter(
      (e) => e.submittedBy.toLowerCase() === user.email.toLowerCase(),
    );
  }

  async create(
    user: AuthenticatedUser,
    input: CreateEntryDto,
    familyId?: string,
  ): Promise<{ entryId: string; submittedAt: string }> {
    const { scriptUrl, secret } = await this.getSheetsConfig(familyId);
    if (scriptUrl && secret) {
      const data = await this.postToSheets<{
        entryId: string;
        submittedAt: string;
      }>(scriptUrl, secret, {
        action: 'create',
        entry: {
          ...input,
          currency: 'INR',
          submittedBy: user.email,
          userName: user.name || user.email,
        },
      });
      return {
        entryId: data.entryId,
        submittedAt: data.submittedAt || new Date().toISOString(),
      };
    }

    const now = new Date().toISOString();
    const entryId = randomUUID();
    this.memoryEntries.unshift({
      id: entryId,
      submittedAt: now,
      submittedBy: user.email,
      userName: user.name || user.email,
      type: input.type,
      title: input.title,
      amountMinor: input.amountMinor,
      currency: 'INR',
      category: input.category,
      expenseDate: input.expenseDate,
      paymentMethod: input.paymentMethod,
      notes: input.notes,
      updatedAt: now,
    });
    return { entryId, submittedAt: now };
  }

  async update(
    user: AuthenticatedUser,
    entryId: string,
    input: UpdateEntryDto,
    familyId?: string,
  ): Promise<{ entryId: string }> {
    const { scriptUrl, secret } = await this.getSheetsConfig(familyId);
    if (scriptUrl && secret) {
      await this.postToSheets(scriptUrl, secret, {
        action: 'update',
        entryId,
        requesterEmail: user.email,
        isAdmin: false,
        entry: input,
      });
      return { entryId };
    }

    const idx = this.memoryEntries.findIndex((e) => e.id === entryId);
    if (idx === -1) throw new NotFoundException('Entry not found');
    if (
      this.memoryEntries[idx].submittedBy.toLowerCase() !==
      user.email.toLowerCase()
    ) {
      throw new ForbiddenException('Forbidden');
    }
    this.memoryEntries[idx] = {
      ...this.memoryEntries[idx],
      ...input,
      updatedAt: new Date().toISOString(),
    };
    return { entryId };
  }

  async remove(
    user: AuthenticatedUser,
    entryId: string,
    familyId?: string,
  ): Promise<{ entryId: string }> {
    const { scriptUrl, secret } = await this.getSheetsConfig(familyId);
    if (scriptUrl && secret) {
      await this.postToSheets(scriptUrl, secret, {
        action: 'delete',
        entryId,
        requesterEmail: user.email,
        isAdmin: false,
      });
      return { entryId };
    }

    const idx = this.memoryEntries.findIndex((e) => e.id === entryId);
    if (idx === -1) throw new NotFoundException('Entry not found');
    if (
      this.memoryEntries[idx].submittedBy.toLowerCase() !==
      user.email.toLowerCase()
    ) {
      throw new ForbiddenException('Forbidden');
    }
    this.memoryEntries.splice(idx, 1);
    return { entryId };
  }
}
