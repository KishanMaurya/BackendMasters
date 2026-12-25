import type { Request } from 'express';
import { callerAddress, isLambdaEvent, onLambda } from './lambda.js';

const request = (headers: Record<string, string>, ip = '10.0.0.1') =>
  ({ headers, ip }) as unknown as Request;

const functionUrl = (sourceIp: string) =>
  JSON.stringify({ http: { method: 'GET', sourceIp }, requestId: 'r' });

describe('Lambda helpers', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('off Lambda', () => {
    beforeEach(() => {
      vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', '');
    });

    it('ignores the context header, which anyone could send', () => {
      expect(onLambda()).toBe(false);
      expect(callerAddress(request({ 'x-amzn-request-context': functionUrl('1.2.3.4') }))).toBe(
        '10.0.0.1',
      );
      expect(isLambdaEvent(request({ 'x-amzn-request-context': 'null' }))).toBe(false);
    });
  });

  describe('on Lambda', () => {
    beforeEach(() => {
      vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', 'backendmasters-api');
    });

    it('uses the address AWS saw, not X-Forwarded-For', () => {
      const req = request({
        'x-amzn-request-context': functionUrl('203.0.113.9'),
        'x-forwarded-for': '9.9.9.9',
      });
      expect(callerAddress(req)).toBe('203.0.113.9');
    });

    it('reads REST API contexts too', () => {
      const context = JSON.stringify({ identity: { sourceIp: '198.51.100.7' } });
      expect(callerAddress(request({ 'x-amzn-request-context': context }))).toBe('198.51.100.7');
    });

    it('falls back to the socket address when the context has none', () => {
      expect(callerAddress(request({}))).toBe('10.0.0.1');
      expect(callerAddress(request({ 'x-amzn-request-context': '{not json' }))).toBe('10.0.0.1');
    });

    it('recognises scheduled events and nothing that came over HTTP', () => {
      expect(isLambdaEvent(request({ 'x-amzn-request-context': 'null' }))).toBe(true);
      expect(isLambdaEvent(request({ 'x-amzn-request-context': functionUrl('1.2.3.4') }))).toBe(
        false,
      );
      expect(isLambdaEvent(request({}))).toBe(false);
    });
  });
});
