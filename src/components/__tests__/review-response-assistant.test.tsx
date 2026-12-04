import { fireEvent, render, screen, within } from '@testing-library/react';
import { generateReviewResponse } from '@/actions/generate-response';
import { getBusinessGoogleReviews, getBusinessProfileStatus, replyToGoogleReview } from '@/actions/google-reviews';
import GoogleReviewsSection from '@/components/google-reviews-section';

jest.mock('@/actions/generate-response', () => ({ generateReviewResponse: jest.fn() }));
jest.mock('@/actions/google-reviews', () => ({
  getBusinessGoogleReviews: jest.fn(),
  getBusinessProfileStatus: jest.fn(),
  replyToGoogleReview: jest.fn(),
}));
jest.mock('@/components/smart-analytics-section', () => () => null);

it('guides the owner through settings, editing and explicit publication', async () => {
  jest.mocked(getBusinessProfileStatus).mockResolvedValue({ connected: true });
  jest.mocked(getBusinessGoogleReviews).mockResolvedValue({
    name: 'Café',
    placeId: 'place-1',
    rating: 5,
    userRatingsTotal: 1,
    source: 'google-business-profile',
    reviews: [{
      authorName: 'Ana',
      text: 'Muy buen café',
      rating: 5,
      time: 1700000000,
      relativeTimeDescription: 'hoy',
      profilePhotoUrl: '',
      reviewName: 'accounts/a/locations/l/reviews/r',
    }],
  });
  jest.mocked(generateReviewResponse).mockResolvedValue('Gracias por visitarnos.');
  jest.mocked(replyToGoogleReview).mockResolvedValue({ ok: true });

  render(<GoogleReviewsSection businessId="business-1" features={['ai-responses']} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir asistente de respuesta para Ana' }));
  const assistant = within(screen.getByRole('dialog', { name: 'Asistente de respuesta Revly' }));
  expect(generateReviewResponse).not.toHaveBeenCalled();
  expect(assistant.getByRole('radio', { name: /Cercano/ })).toBeChecked();
  const formalTone = assistant.getByRole('radio', { name: /Formal/ });
  fireEvent.click(formalTone);
  expect(formalTone).toBeChecked();
  fireEvent.change(assistant.getByLabelText(/Contexto/), { target: { value: 'Tostamos en el local' } });
  fireEvent.change(assistant.getByLabelText(/Palabras o frases a evitar/), { target: { value: 'estimado cliente' } });
  fireEvent.click(assistant.getByRole('button', { name: 'Generar borrador' }));

  const showComplete = await assistant.findByRole('button', { name: 'Mostrar texto completo' });
  expect(assistant.getByRole('button', { name: 'Publicar en Google' })).toBeDisabled();
  fireEvent.click(showComplete);
  const draft = await assistant.findByLabelText(/Revisa y edita el borrador/);
  expect(draft).toHaveValue('Gracias por visitarnos.');
  expect(generateReviewResponse).toHaveBeenCalledWith('Muy buen café', 'Café', 5, {
    tone: 'formal', context: 'Tostamos en el local', avoid: 'estimado cliente',
  });
  expect(replyToGoogleReview).not.toHaveBeenCalled();
  fireEvent.change(draft, { target: { value: 'Gracias, Ana. Nos alegra que te gustara el café.' } });
  fireEvent.click(assistant.getByRole('button', { name: 'Publicar en Google' }));
  expect(await assistant.findByText('Respuesta publicada en Google.')).toBeInTheDocument();
  expect(replyToGoogleReview).toHaveBeenCalledWith('business-1', 'accounts/a/locations/l/reviews/r', 'Gracias, Ana. Nos alegra que te gustara el café.');
});
