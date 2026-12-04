import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { generateReviewResponse } from '@/actions/generate-response';
import { getBusinessGoogleReviews, replyToGoogleReview } from '@/actions/google-reviews';
import GoogleReviewsSection from '@/components/google-reviews-section';

jest.mock('@/actions/generate-response', () => ({ generateReviewResponse: jest.fn() }));
jest.mock('@/actions/google-reviews', () => ({
  getBusinessGoogleReviews: jest.fn(),
  replyToGoogleReview: jest.fn(),
}));
jest.mock('@/components/smart-analytics-section', () => () => null);

it('opens the first pending review and updates the count after explicit publication', async () => {
  jest.mocked(getBusinessGoogleReviews).mockResolvedValue({
    name: 'Café',
    placeId: 'place-1',
    rating: 5,
    userRatingsTotal: 2,
    source: 'google-business-profile',
    reviews: [{
      authorName: 'Luis',
      text: 'Una reseña con respuesta',
      rating: 5,
      time: 1700100000,
      relativeTimeDescription: 'hoy',
      profilePhotoUrl: '',
      hasReply: true,
      reviewName: 'accounts/a/locations/l/reviews/answered',
    }, {
      authorName: 'Ana',
      text: 'Muy buen café',
      rating: 5,
      time: 1700000000,
      relativeTimeDescription: 'hoy',
      profilePhotoUrl: '',
      hasReply: false,
      reviewName: 'accounts/a/locations/l/reviews/r',
    }],
  });
  jest.mocked(generateReviewResponse).mockResolvedValue('Gracias por visitarnos.');
  jest.mocked(replyToGoogleReview).mockResolvedValue({ ok: true });

  render(<GoogleReviewsSection businessId="business-1" features={['ai-responses']} />);
  expect(await screen.findByText('1 reseña pendiente de respuesta')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Responder primera pendiente' }));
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
  fireEvent.click(assistant.getByRole('button', { name: 'Cerrar asistente' }));
  expect(screen.getByText('Al día con las respuestas')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Responder primera pendiente' })).not.toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Reseñas de Google' })).toHaveFocus());
});

it('keeps the assistant available for Places without claiming a pending count', async () => {
  jest.mocked(getBusinessGoogleReviews).mockResolvedValue({
    name: 'Café',
    placeId: 'place-1',
    rating: 5,
    userRatingsTotal: 1,
    source: 'google-places',
    reviews: [{
      authorName: 'Ana', text: 'Buen café', rating: 5, time: 1700000000,
      relativeTimeDescription: 'hoy', profilePhotoUrl: '', reviewName: 'places/1/reviews/2',
    }],
  });

  render(<GoogleReviewsSection businessId="business-1" features={['ai-responses']} />);
  const button = await screen.findByRole('button', { name: 'Abrir asistente de respuesta para Ana' });
  expect(screen.queryByRole('button', { name: 'Responder primera pendiente' })).not.toBeInTheDocument();
  expect(screen.queryByText('Al día con las respuestas')).not.toBeInTheDocument();

  jest.mocked(generateReviewResponse).mockResolvedValue('Gracias por visitarnos.');
  fireEvent.click(button);
  const assistant = within(screen.getByRole('dialog', { name: 'Asistente de respuesta Revly' }));
  fireEvent.click(assistant.getByRole('button', { name: 'Generar borrador' }));
  expect(await assistant.findByText(/Conecta Google Business Profile para publicar/)).toBeInTheDocument();
  expect(assistant.queryByRole('button', { name: 'Publicar en Google' })).not.toBeInTheDocument();
});
