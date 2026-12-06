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
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { FamilyMemberGuard } from '../memberships/guards/family-member.guard';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ListExpensesQueryDto } from './dto/list-expenses-query.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { ExpenseShape } from './expenses.mapper';
import { ExpensesService } from './expenses.service';

@Controller('families/:familyId/expenses')
@UseGuards(FamilyMemberGuard)
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  async create(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateExpenseDto,
  ): Promise<{ expense: ExpenseShape }> {
    const expense = await this.expensesService.create(familyId, userId, dto);
    return { expense };
  }

  @Get()
  async list(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @CurrentUser('id') userId: string,
    @Query() query: ListExpensesQueryDto,
  ) {
    const result = await this.expensesService.list(familyId, userId, query);
    return {
      data: { items: result.items },
      meta: result.meta,
    };
  }

  @Get(':expenseId')
  async findOne(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @Param('expenseId', ParseObjectIdPipe) expenseId: string,
    @CurrentUser('id') userId: string,
  ): Promise<{ expense: ExpenseShape }> {
    const expense = await this.expensesService.findOne(
      familyId,
      expenseId,
      userId,
    );
    return { expense };
  }

  @Patch(':expenseId')
  async update(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @Param('expenseId', ParseObjectIdPipe) expenseId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateExpenseDto,
  ): Promise<{ expense: ExpenseShape }> {
    const expense = await this.expensesService.update(
      familyId,
      expenseId,
      userId,
      dto,
    );
    return { expense };
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':expenseId')
  async remove(
    @Param('familyId', ParseObjectIdPipe) familyId: string,
    @Param('expenseId', ParseObjectIdPipe) expenseId: string,
    @CurrentUser('id') userId: string,
  ): Promise<void> {
    await this.expensesService.remove(familyId, expenseId, userId);
  }
}
