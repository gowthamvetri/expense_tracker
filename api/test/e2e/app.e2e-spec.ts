import { HttpStatus, INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as cookieParser from 'cookie-parser';
import * as request from 'supertest';
import { ERROR_CODES } from '../../src/common/constants/error-codes';
import { AppException } from '../../src/common/exceptions/app.exception';
import { startTestMongo, stopTestMongo } from '../setup/mongo-memory-replset';

describe('Enpence API (e2e)', () => {
  let app: INestApplication;
  let mongoUri: string;

  beforeAll(async () => {
    mongoUri = await startTestMongo();
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = mongoUri;
    process.env.JWT_ACCESS_SECRET =
      'test-secret-at-least-32-characters-long-12345';
    process.env.JWT_ACCESS_TTL = '15m';
    process.env.REFRESH_TOKEN_TTL_DAYS = '30';
    process.env.CORS_ORIGINS = 'http://localhost:3000';
    process.env.WEB_URL = 'http://localhost:3000';

    const { AppModule } = await import('../../src/app.module');
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        exceptionFactory: (errors) =>
          new AppException(
            ERROR_CODES.VALIDATION_ERROR,
            HttpStatus.BAD_REQUEST,
            'Validation failed',
            errors.map((e) => ({
              field: e.property,
              message: Object.values(e.constraints ?? {}).join(', '),
            })),
          ),
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    await stopTestMongo();
  });

  it('GET /api/v1/health returns ok', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { status: 'ok' } });
  });

  it('covers auth rotation, reuse detection, families, concurrency, IDOR, expenses, reports, and export', async () => {
    const server = app.getHttpServer();

    // 1. Register Alice & Bob
    const aliceReg = await request(server).post('/api/v1/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Str0ngPass!99',
    });
    expect(aliceReg.status).toBe(201);
    const aliceToken = aliceReg.body.data.accessToken as string;
    const aliceCookies = aliceReg.headers['set-cookie'] as unknown as string[];
    const initialRefreshCookie = aliceCookies.find((c) =>
      c.startsWith('refresh_token='),
    )!;

    // Duplicate email -> 409
    const dupReg = await request(server).post('/api/v1/auth/register').send({
      name: 'Alice Two',
      email: 'alice@example.com',
      password: 'Str0ngPass!99',
    });
    expect(dupReg.status).toBe(409);
    expect(dupReg.body.error.code).toBe('EMAIL_TAKEN');

    // Wrong password -> 401 generic
    const badLogin = await request(server).post('/api/v1/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error.code).toBe('INVALID_CREDENTIALS');

    // Refresh rotation
    const refresh1 = await request(server)
      .post('/api/v1/auth/refresh')
      .set('Cookie', initialRefreshCookie);
    expect(refresh1.status).toBe(200);
    const rotatedCookie = (
      refresh1.headers['set-cookie'] as unknown as string[]
    ).find((c) => c.startsWith('refresh_token='))!;

    // Reuse of old refresh token revokes the chain
    const reuseAttempt = await request(server)
      .post('/api/v1/auth/refresh')
      .set('Cookie', initialRefreshCookie);
    expect(reuseAttempt.status).toBe(401);

    const afterRevoke = await request(server)
      .post('/api/v1/auth/refresh')
      .set('Cookie', rotatedCookie);
    expect(afterRevoke.status).toBe(401);

    // Register Bob and Charlie
    const bobReg = await request(server).post('/api/v1/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Str0ngPass!99',
    });
    const bobToken = bobReg.body.data.accessToken as string;

    const charlieReg = await request(server).post('/api/v1/auth/register').send({
      name: 'Charlie',
      email: 'charlie@example.com',
      password: 'Str0ngPass!99',
    });
    const charlieToken = charlieReg.body.data.accessToken as string;

    // 2. Alice creates Family A, Bob creates Family B
    const famARes = await request(server)
      .post('/api/v1/families')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ name: 'My Home' });
    expect(famARes.status).toBe(201);
    const familyAId = famARes.body.data.family.id as string;

    const famBRes = await request(server)
      .post('/api/v1/families')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ name: 'Bob Home' });
    expect(famBRes.status).toBe(201);
    const familyBId = famBRes.body.data.family.id as string;

    // IDOR: Bob hitting Family A -> 404
    const idorGet = await request(server)
      .get(`/api/v1/families/${familyAId}`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(idorGet.status).toBe(404);
    expect(idorGet.body.error.code).toBe('FAMILY_NOT_FOUND');

    // 3. Alice creates single-use invitation; Bob & Charlie race concurrently
    const invRes = await request(server)
      .post(`/api/v1/families/${familyAId}/invitations`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ maxUses: 1 });
    expect(invRes.status).toBe(201);
    const inviteCode = invRes.body.data.code as string;

    const [joinBob, joinCharlie] = await Promise.all([
      request(server)
        .post('/api/v1/families/join')
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ code: inviteCode }),
      request(server)
        .post('/api/v1/families/join')
        .set('Authorization', `Bearer ${charlieToken}`)
        .send({ code: inviteCode }),
    ]);

    const statuses = [joinBob.status, joinCharlie.status].sort();
    expect(statuses).toEqual([200, 404]);
    const winnerToken = joinBob.status === 200 ? bobToken : charlieToken;
    const loserToken = joinBob.status === 200 ? charlieToken : bobToken;

    // Non-member (loser) still gets 404 on Family A
    const loserExport = await request(server)
      .get(`/api/v1/families/${familyAId}/reports/export?month=2026-03&format=csv`)
      .set('Authorization', `Bearer ${loserToken}`);
    expect(loserExport.status).toBe(404);

    // Member calling owner-only endpoint -> 403
    const memberInviteAttempt = await request(server)
      .post(`/api/v1/families/${familyAId}/invitations`)
      .set('Authorization', `Bearer ${winnerToken}`)
      .send({ maxUses: 1 });
    expect(memberInviteAttempt.status).toBe(403);

    // Owner cannot leave without transferring ownership -> 409
    const ownerLeave = await request(server)
      .post(`/api/v1/families/${familyAId}/leave`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(ownerLeave.status).toBe(409);

    // 4. Expenses: Alice and winner add expenses
    const exp1 = await request(server)
      .post(`/api/v1/families/${familyAId}/expenses`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: '=SUM(A1:A2) Groceries',
        amountMinor: 120000,
        category: 'groceries',
        expenseDate: '2026-03-31',
        paymentMethod: 'upi',
      });
    expect(exp1.status).toBe(201);
    const exp1Id = exp1.body.data.expense.id as string;

    const exp2 = await request(server)
      .post(`/api/v1/families/${familyAId}/expenses`)
      .set('Authorization', `Bearer ${winnerToken}`)
      .send({
        title: 'Auto',
        amountMinor: 30000,
        category: 'transportation',
        expenseDate: '2026-04-01',
      });
    expect(exp2.status).toBe(201);
    const exp2Id = exp2.body.data.expense.id as string;

    // Extra field familyId rejected -> 400
    const badExtra = await request(server)
      .post(`/api/v1/families/${familyAId}/expenses`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Hack',
        amountMinor: 100,
        category: 'food',
        expenseDate: '2026-03-01',
        familyId: familyBId,
      });
    expect(badExtra.status).toBe(400);

    // Ownership: Owner Alice cannot edit member's expense -> 403
    const ownerEditMember = await request(server)
      .patch(`/api/v1/families/${familyAId}/expenses/${exp2Id}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ title: 'Edited' });
    expect(ownerEditMember.status).toBe(403);
    expect(ownerEditMember.body.error.code).toBe('NOT_EXPENSE_OWNER');

    // Cross-family expense lookup -> 404
    const crossExp = await request(server)
      .get(`/api/v1/families/${familyBId}/expenses/${exp1Id}`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(crossExp.status).toBe(404);

    // 5. Reports: boundary dates (2026-03 vs 2026-04)
    const marchSummary = await request(server)
      .get(`/api/v1/families/${familyAId}/reports/monthly/2026/03/summary`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(marchSummary.status).toBe(200);
    expect(marchSummary.body.data.totalMinor).toBe(120000);
    expect(marchSummary.body.data.transactionCount).toBe(1);
    expect(marchSummary.body.data.daily).toHaveLength(31);

    const marchDays = await request(server)
      .get(`/api/v1/families/${familyAId}/reports/monthly/2026/03/days`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(marchDays.status).toBe(200);
    expect(marchDays.body.data.days).toHaveLength(1);
    expect(marchDays.body.data.days[0].date).toBe('2026-03-31');

    // 6. Export CSV & XLSX
    const csvRes = await request(server)
      .get(`/api/v1/families/${familyAId}/reports/export?month=2026-03&format=csv`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain("'=SUM(A1:A2) Groceries");
    expect(csvRes.text).toContain('1200.00');

    const xlsxRes = await request(server)
      .get(`/api/v1/families/${familyAId}/reports/export?month=2026-03&format=xlsx`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(xlsxRes.status).toBe(200);
    expect(xlsxRes.headers['content-type']).toContain(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  });
});
