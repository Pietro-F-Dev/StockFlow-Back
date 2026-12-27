import request from 'supertest';
import app from '../src/app';
import { setupTestDB, teardownTestDB, clearDB } from './dbSetup';
import { createTestProduct, createTestUser, generateToken } from './helpers';
import { Product } from '../src/models/Product';
import { csvText } from '../src/services/report.service';

beforeAll(setupTestDB);
afterAll(teardownTestDB);
beforeEach(clearDB);

describe('concurrent requests', () => {
  it('cancelling the same sale several times at once restores stock only once', async () => {
    const user = await createTestUser('seller');
    const auth = `Bearer ${generateToken(user._id.toString(), 'seller')}`;
    const product = await createTestProduct({ quantity: 10 });
    const sale = await request(app)
      .post('/api/sales')
      .set('Authorization', auth)
      .send({ items: [{ productId: product._id.toString(), qty: 3 }] });

    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .post(`/api/sales/${sale.body._id}/cancel`)
          .set('Authorization', auth)
          .send({ reason: 'test' }),
      ),
    );

    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect((await Product.findById(product._id))?.quantity).toBe(10);
  });

  it('a refresh token used several times at once yields a single session', async () => {
    const user = await createTestUser('seller');
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'password123' });

    const results = await Promise.all(
      Array.from({ length: 4 }, () =>
        request(app).post('/api/auth/refresh').send({ refreshToken: login.body.refreshToken }),
      ),
    );

    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
  });
});

describe('csvText', () => {
  it.each([
    ['Caneca', 'Caneca'],
    ['Copo, 300 ml', '"Copo, 300 ml"'],
    ['Tela 14"', '"Tela 14"""'],
    ['=1+1', "'=1+1"],
    ['@SUM(A1)', "'@SUM(A1)"],
    ['=HYPERLINK("http://x","y")', `"'=HYPERLINK(""http://x"",""y"")"`],
  ])('escapes %s', (input, expected) => {
    expect(csvText(input)).toBe(expected);
  });
});

describe('rate limiting', () => {
  it('announces a limit on every API route', async () => {
    const res = await request(app).get('/api/products');
    expect(res.headers['ratelimit-limit']).toBe('300');
  });
});
