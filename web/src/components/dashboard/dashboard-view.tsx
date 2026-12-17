'use client';

import * as React from 'react';
import {
  ArrowRight,
  IndianRupee,
  Receipt,
  Tag,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorState } from '@/components/common/error-state';
import { MemberAvatar } from '@/components/common/member-avatar';
import { MoneyText } from '@/components/common/money-text';
import { MonthNavigator } from '@/components/common/month-navigator';
import { PageSkeleton } from '@/components/common/page-skeleton';
import { StatCard } from '@/components/common/stat-card';
import { AddExpenseButton } from '@/components/expenses/add-expense-button';
import { CATEGORY_META } from '@/components/expenses/categories';
import { CategoryChip } from '@/components/expenses/category-chip';
import { PageHeader } from '@/components/layout/page-header';
import { ExportMenu } from '@/components/reports/export-menu';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable';
import { useExpenses } from '@/hooks/expenses/use-expenses';
import { useActiveFamily } from '@/hooks/families/use-active-family';
import { useMonthlySummary } from '@/hooks/reports/use-reports';
import { ROUTES } from '@/lib/constants/routes';
import { getCurrentMonthKey } from '@/lib/date';
import { formatMoney } from '@/lib/money';

export function DashboardView() {
  const { activeFamily, activeFamilyId } = useActiveFamily();
  const [month, setMonth] = React.useState(() => getCurrentMonthKey());

  const {
    data: summary,
    isPending,
    isError,
    refetch,
  } = useMonthlySummary(activeFamilyId, month);

  const { data: recentData } = useExpenses(activeFamilyId, {
    month,
    limit: 5,
    sort: 'createdAt',
    order: 'desc',
  });

  if (isPending) {
    return <PageSkeleton />;
  }

  if (isError || !summary) {
    return (
      <ErrorState
        title="Couldn't load dashboard"
        onRetry={() => refetch()}
      />
    );
  }

  const prevTotal = summary.previousMonthTotalMinor;
  let vsLastMonth = 'No prior month data';
  if (prevTotal > 0) {
    const diffPct = ((summary.totalMinor - prevTotal) / prevTotal) * 100;
    const arrow = diffPct >= 0 ? '▲' : '▼';
    vsLastMonth = `${arrow} ${Math.abs(diffPct).toFixed(1)}% vs last month`;
  } else if (summary.totalMinor > 0) {
    vsLastMonth = 'First active month';
  }

  const chartData = summary.daily.map((d) => ({
    day: d.date.slice(-2),
    date: d.date,
    expense: d.totalMinor / 100,
    income: (d.incomeMinor ?? 0) / 100,
  }));

  const topCategories = summary.byCategory.slice(0, 6);
  const maxCategoryMinor = topCategories[0]?.totalMinor || 1;
  const maxMemberMinor = summary.byMember[0]?.totalMinor || 1;

  const chartConfig = {
    expense: {
      label: 'Spent',
      color: 'var(--chart-1)',
    },
    income: {
      label: 'Income',
      color: 'var(--chart-2)',
    },
  } satisfies ChartConfig;

  const dailyChartCard = (
    <Card className="h-full min-w-0 overflow-hidden">
      <CardHeader>
        <CardTitle>Daily spending & income</CardTitle>
      </CardHeader>
      <CardContent className="min-w-0">
        <ChartContainer
          config={chartConfig}
          className="h-[240px] w-full min-w-0 aspect-auto"
        >
          <BarChart
            data={chartData}
            margin={{ top: 4, right: 4, left: -12, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              fontSize={11}
              minTickGap={14}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              fontSize={11}
              width={48}
              tickFormatter={(v) => `₹${v}`}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  formatter={(value) =>
                    formatMoney(Math.round(Number(value) * 100), summary.currency)
                  }
                  labelFormatter={(_label, payload) =>
                    payload?.[0]?.payload?.date ?? ''
                  }
                />
              }
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar
              dataKey="expense"
              fill="var(--color-expense)"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="income"
              fill="var(--color-income)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );

  const categoryCard = (
    <Card className="h-full min-w-0 overflow-hidden">
      <CardHeader>
        <CardTitle>By category</CardTitle>
      </CardHeader>
      <CardContent className="min-w-0 space-y-3">
        {topCategories.map((cat) => {
          const isIncome = cat.type === 'income';
          const baseTotal = isIncome
            ? summary.totalIncomeMinor || 1
            : summary.totalMinor || 1;
          const pct = Math.round((cat.totalMinor / baseTotal) * 100);
          const barWidth = Math.max(
            4,
            Math.round((cat.totalMinor / maxCategoryMinor) * 100),
          );
          const meta = CATEGORY_META[cat.category] ?? CATEGORY_META.other;
          return (
            <div key={`${cat.type}-${cat.category}`} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate font-medium">
                  {meta.label}
                  {isIncome ? (
                    <span className="ml-1.5 text-xs font-normal text-emerald-600 dark:text-emerald-400">
                      (Income)
                    </span>
                  ) : null}
                </span>
                <span
                  className={
                    isIncome
                      ? 'shrink-0 text-emerald-600 dark:text-emerald-400 tabular-nums'
                      : 'shrink-0 text-muted-foreground tabular-nums'
                  }
                >
                  {isIncome ? '+' : ''}
                  <MoneyText
                    amountMinor={cat.totalMinor}
                    currency={summary.currency}
                  />{' '}
                  <span className="text-xs text-muted-foreground">
                    ({pct}%)
                  </span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${barWidth}%`,
                    backgroundColor: meta.dotColor,
                  }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Overview of ${activeFamily?.name ?? 'your family'}`}
        actions={
          <>
            <MonthNavigator month={month} onChange={setMonth} />
            <ExportMenu month={month} />
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total spent"
          value={
            <MoneyText
              amountMinor={summary.totalExpenseMinor ?? summary.totalMinor}
              currency={summary.currency}
            />
          }
          sublabel={vsLastMonth}
          icon={<IndianRupee className="h-4 w-4" />}
        />
        <StatCard
          label="Total income"
          value={
            <span className="text-emerald-600 dark:text-emerald-400">
              <MoneyText
                amountMinor={summary.totalIncomeMinor ?? 0}
                currency={summary.currency}
              />
            </span>
          }
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatCard
          label="Net balance"
          value={
            <MoneyText
              amountMinor={summary.netBalanceMinor ?? -summary.totalMinor}
              currency={summary.currency}
            />
          }
          sublabel={`${summary.transactionCount} transactions`}
          icon={<Receipt className="h-4 w-4" />}
        />
        <StatCard
          label="Top category"
          value={
            summary.topCategory ? (
              <CategoryChip category={summary.topCategory.category} />
            ) : (
              '—'
            )
          }
          sublabel={
            summary.topCategory ? (
              <MoneyText
                amountMinor={summary.topCategory.totalMinor}
                currency={summary.currency}
              />
            ) : (
              'No expenses yet'
            )
          }
          icon={<Tag className="h-4 w-4" />}
        />
      </div>

      {summary.transactionCount === 0 ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6" />}
          title="No expenses this month"
          description="Add your family's first expense for this month to see breakdowns and charts."
          action={<AddExpenseButton label="Add first expense" />}
        />
      ) : (
        <>
          {/* Desktop resizable panels */}
          <div className="hidden lg:block">
            <ResizablePanelGroup direction="horizontal" className="gap-2">
              <ResizablePanel defaultSize={60} minSize={35}>
                {dailyChartCard}
              </ResizablePanel>
              <ResizableHandle withHandle />
              <ResizablePanel defaultSize={40} minSize={30}>
                {categoryCard}
              </ResizablePanel>
            </ResizablePanelGroup>
          </div>

          {/* Mobile / tablet stacked layout */}
          <div className="grid min-w-0 grid-cols-1 gap-6 lg:hidden">
            {dailyChartCard}
            {categoryCard}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Recent expenses</CardTitle>
                <Button variant="ghost" size="sm" asChild>
                  <Link href={ROUTES.MONTHLY_DETAIL(month)}>
                    View all
                    <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="divide-y">
                {(recentData?.items ?? []).map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="truncate font-medium">{exp.title}</div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{CATEGORY_META[exp.category]?.label}</span>
                        <span>·</span>
                        <span>{exp.createdBy.name}</span>
                      </div>
                    </div>
                    <MoneyText
                      amountMinor={exp.amountMinor}
                      currency={exp.currency}
                      className="ml-3 shrink-0"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Activity by member</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {summary.byMember.map((mem) => {
                  const width = Math.max(
                    4,
                    Math.round((mem.totalMinor / maxMemberMinor) * 100),
                  );
                  const expMinor = mem.expenseMinor ?? mem.totalMinor;
                  const incMinor = mem.incomeMinor ?? 0;
                  return (
                    <div key={mem.userId} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div className="flex items-center gap-2">
                          <MemberAvatar name={mem.name} className="h-6 w-6" />
                          <span className="font-medium">
                            {mem.name}
                            {!mem.isActiveMember ? (
                              <span className="ml-1 text-xs text-muted-foreground">
                                (Former)
                              </span>
                            ) : null}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs tabular-nums">
                          {expMinor > 0 ? (
                            <span className="text-muted-foreground">
                              Spent:{' '}
                              <MoneyText
                                amountMinor={expMinor}
                                currency={summary.currency}
                                className="text-foreground"
                              />
                            </span>
                          ) : null}
                          {incMinor > 0 ? (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              +
                              <MoneyText
                                amountMinor={incMinor}
                                currency={summary.currency}
                              />
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${width}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
