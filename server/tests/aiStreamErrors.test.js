const { getAiStreamError, sendAiStreamError } = require('../utils/aiStreamErrors');

const createResponse = (headersSent = false) => ({
  headersSent,
  statusCode: null,
  body: null,
  output: '',
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
  write(chunk) {
    this.output += chunk;
  },
  end() {
    this.ended = true;
  },
});

describe('AI stream errors', () => {
  it('returns an actionable message for network policy blocks without exposing HTML', () => {
    const response = createResponse();

    sendAiStreamError(
      response,
      { status: 503, message: '<html>Web Page Blocked under Network Policy AI-platform-service</html>' },
      'test chat'
    );

    expect(response.statusCode).toBe(503);
    expect(response.body.message).toContain('network security policy');
    expect(response.body.message).toContain('api.groq.com');
    expect(response.body.message).not.toContain('<html>');
  });

  it('reports an actionable certificate trust error', () => {
    const response = createResponse();

    sendAiStreamError(
      response,
      { cause: { cause: { code: 'SELF_SIGNED_CERT_IN_CHAIN' } } },
      'test chat'
    );

    expect(response.statusCode).toBe(503);
    expect(response.body.message).toContain('Certificate validation must remain enabled');
  });

  it('ends an existing stream with a structured error event', () => {
    const response = createResponse(true);

    sendAiStreamError(response, { status: 502, message: 'AI response parsing failed' }, 'test chat');

    expect(response.output).toContain('event: error\n');
    expect(response.output).toContain('"error":true');
    expect(response.output).toContain('"message":"The AI provider returned an incomplete or invalid result.');
    expect(response.ended).toBe(true);
  });

  it('does not mislabel unrelated server errors as AI provider failures', () => {
    expect(getAiStreamError(new Error('MongoDB unavailable'))).toEqual({
      status: 500,
      message: 'An unexpected server error interrupted this request. Please retry.',
    });
  });

  it('only reports an oversized chat context when the provider identifies a context limit', () => {
    expect(getAiStreamError({ status: 400, message: 'Invalid request parameter' }).message)
      .toContain('model and request requirements');
    expect(getAiStreamError({ status: 400, error: { message: 'context_length_exceeded' } }).message)
      .toContain('context exceeded the provider limit');
  });
});
