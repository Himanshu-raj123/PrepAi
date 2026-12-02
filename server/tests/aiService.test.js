const mockCreate = jest.fn();

jest.mock('groq-sdk', () => jest.fn().mockImplementation(() => ({
  chat: { completions: { create: mockCreate } },
})));

process.env.GROQ_API_KEY = 'test-key';

const { evaluateAnswer, generateCareerChatStream } = require('../services/aiService');

describe('AI answer evaluation', () => {
  beforeEach(() => {
    mockCreate.mockReset();
  });

  it('grades an MCQ using the explicit correct option, not the explanatory answer', async () => {
    const result = await evaluateAnswer(
      'Which item is correct?',
      'MCQ',
      'A library that helps build user interfaces.',
      'React',
      '',
      'React'
    );

    expect(result.score).toBe(10);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('returns zero for an incorrect MCQ option', async () => {
    const result = await evaluateAnswer(
      'Which item is correct?',
      'MCQ',
      'A library that helps build user interfaces.',
      'Angular',
      '',
      'React'
    );

    expect(result.score).toBe(0);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('propagates provider failures instead of returning a fabricated score', async () => {
    const providerError = Object.assign(new Error('Provider unavailable'), {
      name: 'APIConnectionError',
    });
    mockCreate.mockRejectedValue(providerError);

    await expect(
      evaluateAnswer('Explain closures.', 'Descriptive', 'A closure retains lexical scope.', 'A closure captures variables.')
    ).rejects.toBe(providerError);
  });

  it('bounds saved chat and roadmap context sent to the career chat model', async () => {
    const stream = { async *[Symbol.asyncIterator]() {} };
    mockCreate.mockResolvedValue(stream);
    const plan = {
      studyRoadmap: 'Learn the fundamentals. '.repeat(1000),
      interviewRoadmap: 'Practice weekly.',
      weeklyLearningPlan: 'Study four days per week.',
      projectIdeas: ['Build a portfolio app.'],
      revisionSuggestions: 'Review data structures.',
      personalizedAdvice: 'Stay consistent.',
      chatHistory: [{ role: 'user', content: 'A very old message'.repeat(1000) }],
    };

    await generateCareerChatStream('Candidate', 'No interviews yet.', plan, [
      ...Array.from({ length: 10 }, (_, index) => ({
        role: index % 2 === 0 ? 'user' : 'assistant',
        content: `Old chat ${index}. `.repeat(1000),
      })),
      { role: 'user', content: 'How do I start?' },
    ]);

    const [request] = mockCreate.mock.calls[0];
    expect(request.messages[0].content.length).toBeLessThan(7000);
    expect(request.messages.slice(1).reduce((total, message) => total + message.content.length, 0)).toBeLessThanOrEqual(6000);
    expect(request.messages[request.messages.length - 1]).toEqual({ role: 'user', content: 'How do I start?' });
    expect(request.messages.some(message => message.content.includes('Old chat 0.'))).toBe(false);
  });
});
