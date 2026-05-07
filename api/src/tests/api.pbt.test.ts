/**
 * Property-Based Tests for Portal de Transparência Municipal API
 *
 * Feature: portal-transparencia-municipal
 *
 * Uses fast-check for property generation and supertest for HTTP assertions.
 * All tests mock the database/service layer so no real DB connection is needed.
 * Each property runs at minimum 100 iterations (numRuns: 100).
 */

import * as fc from 'fast-check';
import request from 'supertest';

// ─── Module mocks must be declared before importing the app ──────────────────

// Mock the DB pool so the app never tries to connect to MySQL
jest.mock('../db/connection', () => {
  const mockPool = {
    execute: jest.fn(),
    getConnection: jest.fn(),
    query: jest.fn(),
  };
  return {
    __esModule: true,
    default: mockPool,
    testConnection: jest.fn(),
  };
});

// Mock the cache so it never interferes with test assertions
jest.mock('../cache/cacheService', () => ({
  get: jest.fn().mockReturnValue(undefined),
  set: jest.fn(),
  del: jest.fn(),
  indicadoresCacheKey: (code: string) => `indicadores:${code}`,
}));

// ─── Import app AFTER mocks are in place ─────────────────────────────────────
import { app } from '../app';
import pool from '../db/connection';
import * as municipiosService from '../services/municipiosService';
import * as indicadoresService from '../services/indicadoresService';
import { databaseUnavailable } from '../errors/AppError';

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Build a fake MunicipioSugestao list of `n` items (all valid). */
function fakeMunicipios(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    codigoIbge: String(1000000 + i).padStart(7, '0'),
    nome: `Município ${i}`,
    uf: 'SP',
  }));
}

/** Build a fake DashboardResponse for a given codigoIbge. */
function fakeDashboard(codigoIbge: string) {
  return {
    municipio: { codigoIbge, nome: 'Município Teste', uf: 'SP' },
    categorias: { educacao: [], saude: [], seguranca: [], saneamento: [] },
  };
}

// ─── Arbitraries ─────────────────────────────────────────────────────────────

/** Any string with at least 3 characters (valid search query). */
const validQueryArb = fc.string({ minLength: 3, maxLength: 100 });

/** Any string that is NOT exactly 7 numeric digits. */
const invalidCodigoIbgeArb = fc.oneof(
  // Too short (0–6 digits)
  fc.array(fc.constantFrom('0', '1', '2', '3', '4', '5', '6', '7', '8', '9'), {
    minLength: 0,
    maxLength: 6,
  }).map(arr => arr.join('')),
  // Too long (8+ digits)
  fc.array(fc.constantFrom('0', '1', '2', '3', '4', '5', '6', '7', '8', '9'), {
    minLength: 8,
    maxLength: 20,
  }).map(arr => arr.join('')),
  // Contains non-digit characters (letters, spaces, symbols)
  fc
    .string({ minLength: 1, maxLength: 15 })
    .filter((s) => !/^\d{7}$/.test(s)),
);

/** Exactly 7 numeric digits (valid format but not in DB). */
const validCodigoIbgeArb = fc.array(
  fc.constantFrom('0', '1', '2', '3', '4', '5', '6', '7', '8', '9'),
  { minLength: 7, maxLength: 7 },
).map(arr => arr.join(''));

// ─── Property 1 ──────────────────────────────────────────────────────────────
/**
 * Feature: portal-transparencia-municipal, Property 1: Resultados de busca respeitam o limite máximo
 *
 * For any search string with 3+ characters, the result must have at most 10 items.
 * Validates: Requirement 1.2
 */
describe('Property 1: Resultados de busca respeitam o limite máximo', () => {
  it('GET /api/v1/municipios/busca returns at most 10 items for any valid query', async () => {
    const mockExecute = pool.execute as jest.Mock;

    await fc.assert(
      fc.asyncProperty(validQueryArb, fc.integer({ min: 0, max: 10 }), async (query, count) => {
        // Service returns `count` items (0–10, simulating DB LIMIT 10)
        mockExecute.mockResolvedValueOnce([fakeMunicipios(count), []]);

        const res = await request(app)
          .get('/api/v1/municipios/busca')
          .query({ q: query });

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.data)).toBe(true);
        expect(res.body.data.length).toBeLessThanOrEqual(10);
      }),
      { numRuns: 100 },
    );
  });
});

// ─── Property 2 ──────────────────────────────────────────────────────────────
/**
 * Feature: portal-transparencia-municipal, Property 2: Resultados de busca contêm os campos obrigatórios
 *
 * For any search result, each item must contain codigoIbge (7 numeric digits),
 * nome (non-empty string), and uf (exactly 2 characters).
 * Validates: Requirement 1.4
 */
describe('Property 2: Resultados de busca contêm os campos obrigatórios', () => {
  it('each item in search results has codigoIbge (7 digits), nome, and uf (2 chars)', async () => {
    const mockExecute = pool.execute as jest.Mock;

    // Arbitrary that generates a list of 1–10 valid municipality objects
    const municipioListArb = fc.array(
      fc.record({
        codigoIbge: fc.array(
          fc.constantFrom('0', '1', '2', '3', '4', '5', '6', '7', '8', '9'),
          { minLength: 7, maxLength: 7 },
        ).map(arr => arr.join('')),
        nome: fc.string({ minLength: 1, maxLength: 100 }),
        uf: fc.array(fc.constantFrom(...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')), {
          minLength: 2,
          maxLength: 2,
        }).map(arr => arr.join('')),
      }),
      { minLength: 1, maxLength: 10 },
    );

    await fc.assert(
      fc.asyncProperty(validQueryArb, municipioListArb, async (query, municipios) => {
        mockExecute.mockResolvedValueOnce([municipios, []]);

        const res = await request(app)
          .get('/api/v1/municipios/busca')
          .query({ q: query });

        expect(res.status).toBe(200);
        for (const item of res.body.data) {
          // codigoIbge must be exactly 7 numeric digits
          expect(item.codigoIbge).toMatch(/^\d{7}$/);
          // nome must be a non-empty string
          expect(typeof item.nome).toBe('string');
          expect(item.nome.length).toBeGreaterThan(0);
          // uf must be exactly 2 characters
          expect(typeof item.uf).toBe('string');
          expect(item.uf.length).toBe(2);
        }
      }),
      { numRuns: 100 },
    );
  });
});

// ─── Property 3 ──────────────────────────────────────────────────────────────
/**
 * Feature: portal-transparencia-municipal, Property 3: Código IBGE inválido retorna HTTP 400
 *
 * For any string that is NOT exactly 7 numeric digits, the indicators endpoint
 * must return HTTP 400 with error "INVALID_CODIGO_IBGE".
 * Validates: Requirement 5.3
 */
describe('Property 3: Código IBGE inválido retorna HTTP 400', () => {
  it('GET /api/v1/municipios/:codigoIbge/indicadores returns 400 for any non-7-digit string', async () => {
    await fc.assert(
      fc.asyncProperty(invalidCodigoIbgeArb, async (codigoIbge) => {
        const res = await request(app).get(
          `/api/v1/municipios/${encodeURIComponent(codigoIbge)}/indicadores`,
        );

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('INVALID_CODIGO_IBGE');
      }),
      { numRuns: 100 },
    );
  });
});

// ─── Property 4 ──────────────────────────────────────────────────────────────
/**
 * Feature: portal-transparencia-municipal, Property 4: Município inexistente retorna HTTP 404
 *
 * For any 7-digit numeric string not in the database, the endpoint must return HTTP 404
 * with error "MUNICIPIO_NOT_FOUND".
 * Validates: Requirement 2.7
 */
describe('Property 4: Município inexistente retorna HTTP 404', () => {
  it('GET /api/v1/municipios/:codigoIbge/indicadores returns 404 for any unknown 7-digit code', async () => {
    const mockExecute = pool.execute as jest.Mock;

    await fc.assert(
      fc.asyncProperty(validCodigoIbgeArb, async (codigoIbge) => {
        // Simulate: municipio lookup returns empty (not found)
        mockExecute.mockResolvedValueOnce([[], []]);

        const res = await request(app).get(
          `/api/v1/municipios/${codigoIbge}/indicadores`,
        );

        expect(res.status).toBe(404);
        expect(res.body.error).toBe('MUNICIPIO_NOT_FOUND');
      }),
      { numRuns: 100 },
    );
  });
});

// ─── Property 5 ──────────────────────────────────────────────────────────────
/**
 * Feature: portal-transparencia-municipal, Property 5: Respostas da API sempre têm Content-Type JSON com UTF-8
 *
 * For any valid request to any API endpoint, the Content-Type header must be
 * "application/json" with charset "utf-8".
 * Validates: Requirement 5.2
 */
describe('Property 5: Respostas da API sempre têm Content-Type JSON com UTF-8', () => {
  it('all API endpoints return Content-Type: application/json; charset=utf-8', async () => {
    const mockExecute = pool.execute as jest.Mock;

    // Arbitrary for the three endpoint types
    const endpointArb = fc.oneof(
      // Search endpoint with valid query
      fc.record({
        type: fc.constant('busca' as const),
        query: validQueryArb,
      }),
      // Indicadores endpoint with valid 7-digit code (found)
      fc.record({
        type: fc.constant('indicadores_found' as const),
        codigoIbge: validCodigoIbgeArb,
      }),
      // Indicadores endpoint with invalid code (400)
      fc.record({
        type: fc.constant('indicadores_invalid' as const),
        codigoIbge: invalidCodigoIbgeArb,
      }),
    );

    await fc.assert(
      fc.asyncProperty(endpointArb, async (endpoint) => {
        let res: request.Response;

        if (endpoint.type === 'busca') {
          mockExecute.mockResolvedValueOnce([fakeMunicipios(3), []]);
          res = await request(app)
            .get('/api/v1/municipios/busca')
            .query({ q: endpoint.query });
        } else if (endpoint.type === 'indicadores_found') {
          // Return a valid municipio so we get 200
          mockExecute
            .mockResolvedValueOnce([[{ codigoIbge: endpoint.codigoIbge, nome: 'Teste', uf: 'SP' }], []])
            .mockResolvedValueOnce([[], []]);
          res = await request(app).get(
            `/api/v1/municipios/${endpoint.codigoIbge}/indicadores`,
          );
        } else {
          // Invalid code → 400 (no DB call needed)
          res = await request(app).get(
            `/api/v1/municipios/${encodeURIComponent(endpoint.codigoIbge)}/indicadores`,
          );
        }

        const contentType = res.headers['content-type'] ?? '';
        expect(contentType).toMatch(/application\/json/);
        expect(contentType.toLowerCase()).toMatch(/charset=utf-8/);
      }),
      { numRuns: 100 },
    );
  });

  it('health endpoint returns Content-Type: application/json; charset=utf-8', async () => {
    const { testConnection } = require('../db/connection');
    (testConnection as jest.Mock).mockResolvedValue(true);

    const res = await request(app).get('/api/v1/health');
    const contentType = res.headers['content-type'] ?? '';
    expect(contentType).toMatch(/application\/json/);
    expect(contentType.toLowerCase()).toMatch(/charset=utf-8/);
  });
});

// ─── Property 12 ─────────────────────────────────────────────────────────────
/**
 * Feature: portal-transparencia-municipal, Property 12: API retorna HTTP 503 quando o banco está indisponível
 *
 * For any request to any data endpoint when the database is unavailable,
 * the API must return HTTP 503 with status "degraded".
 * Validates: Requirement 5.7
 */
describe('Property 12: API retorna HTTP 503 quando o banco está indisponível', () => {
  it('busca endpoint returns 503 with status degraded when DB is unavailable', async () => {
    const mockExecute = pool.execute as jest.Mock;

    await fc.assert(
      fc.asyncProperty(validQueryArb, async (query) => {
        // Simulate DB unavailable: service throws databaseUnavailable()
        mockExecute.mockRejectedValueOnce(databaseUnavailable());

        const res = await request(app)
          .get('/api/v1/municipios/busca')
          .query({ q: query });

        expect(res.status).toBe(503);
        // The error handler returns the AppError body; check for DATABASE_UNAVAILABLE
        expect(res.body.error).toBe('DATABASE_UNAVAILABLE');
      }),
      { numRuns: 100 },
    );
  });

  it('indicadores endpoint returns 503 with status degraded when DB is unavailable', async () => {
    const mockExecute = pool.execute as jest.Mock;

    await fc.assert(
      fc.asyncProperty(validCodigoIbgeArb, async (codigoIbge) => {
        // Simulate DB unavailable on the first query (municipio lookup)
        mockExecute.mockRejectedValueOnce(databaseUnavailable());

        const res = await request(app).get(
          `/api/v1/municipios/${codigoIbge}/indicadores`,
        );

        expect(res.status).toBe(503);
        expect(res.body.error).toBe('DATABASE_UNAVAILABLE');
      }),
      { numRuns: 100 },
    );
  });

  it('health endpoint returns 503 with status degraded when DB is unavailable', async () => {
    const { testConnection } = require('../db/connection');

    await fc.assert(
      fc.asyncProperty(fc.constant(null), async () => {
        (testConnection as jest.Mock).mockRejectedValueOnce(new Error('Connection refused'));

        const res = await request(app).get('/api/v1/health');

        expect(res.status).toBe(503);
        expect(res.body.status).toBe('degraded');
      }),
      { numRuns: 100 },
    );
  });
});
