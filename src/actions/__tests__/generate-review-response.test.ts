/** @jest-environment node */

import { generateReviewResponse } from '@/actions/generate-response';

const apiKey = process.env.GROQ_API_KEY;

function mockDraft(content: string) {
  return jest.spyOn(global, 'fetch').mockResolvedValue(
    Response.json({ choices: [{ message: { content } }] }),
  );
}

beforeEach(() => {
  process.env.GROQ_API_KEY = 'test-key';
});

afterEach(() => {
  if (apiKey === undefined) delete process.env.GROQ_API_KEY;
  else process.env.GROQ_API_KEY = apiKey;
  jest.restoreAllMocks();
});

it('passes the chosen tone and public context as parameters', async () => {
  const request = mockDraft('Gracias por avisarnos del cambio.');
  await expect(generateReviewResponse('El horario estaba mal', 'Café', 2, {
    tone: 'formal',
    context: ' Cambiamos el horario ayer. ',
    avoid: ' inconveniente, estimado cliente ',
  })).resolves.toBe('Gracias por avisarnos del cambio.');

  const payload = JSON.parse(String(request.mock.calls[0][1]?.body));
  expect(JSON.parse(payload.messages[1].content)).toMatchObject({
    tone: 'Formal y respetuoso',
    context: 'Cambiamos el horario ayer.',
    wordsAndPhrasesToAvoid: ['inconveniente', 'estimado cliente'],
  });
});

it('rejects a draft containing an excluded phrase', async () => {
  mockDraft('Gracias, ESTIMADO\ncliente.');
  await expect(generateReviewResponse('Buen café', 'Café', 5, {
    avoid: 'estimado cliente',
  })).rejects.toThrow('El borrador contiene una palabra o frase que pediste evitar.');
});

it('accepts a term that only occurs as part of another word', async () => {
  mockDraft('Te esperamos en nuestro local.');
  await expect(generateReviewResponse('Buen café', 'Café', 5, {
    avoid: 'oca',
  })).resolves.toBe('Te esperamos en nuestro local.');
});
