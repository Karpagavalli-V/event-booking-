import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { EventItem } from '../services/eventApi';
import { EventCarousel } from './EventCarousel';

const carouselEvents: EventItem[] = [
  {
    id: 'c-1',
    eventCode: 'EVT-CAR-01',
    name: 'Carousel Show Alpha',
    venue: 'Hall One',
    city: 'Mumbai',
    category: 'Music',
    dateTime: '2027-01-10T18:00:00.000Z',
    price: 750,
    availableSeats: 50,
    createdAt: '2026-12-12T08:00:00.000Z',
    updatedAt: '2026-12-12T08:00:00.000Z',
  },
  {
    id: 'c-2',
    eventCode: 'EVT-CAR-02',
    name: 'Carousel Show Beta',
    venue: 'Hall Two',
    city: 'Delhi',
    category: 'Technology',
    dateTime: '2027-01-14T18:00:00.000Z',
    price: 1200,
    availableSeats: 35,
    createdAt: '2026-12-12T08:00:00.000Z',
    updatedAt: '2026-12-12T08:00:00.000Z',
  },
];

describe('EventCarousel', () => {
  it('renders horizontal carousel items, supports scroll controls cleanly, and selects an event', async () => {
    const user = userEvent.setup();
    const onSelectEvent = vi.fn();
    Element.prototype.scrollBy = vi.fn();

    render(
      <EventCarousel
        headingId="test-carousel-heading"
        title="Trending Events"
        subtitle="Curated StagePass demo picks"
        events={carouselEvents}
        referenceTime={new Date('2026-12-15T00:00:00.000Z').getTime()}
        onSelectEvent={onSelectEvent}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Trending Events' })).toBeInTheDocument();
    expect(screen.getByText('Carousel Show Alpha')).toBeInTheDocument();
    expect(screen.getByText('Carousel Show Beta')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /scroll next events/i }));
    await user.click(screen.getByRole('button', { name: /scroll previous events/i }));
    expect(Element.prototype.scrollBy).toHaveBeenCalled();

    const detailButtons = screen.getAllByRole('button', { name: /view details/i });
    await user.click(detailButtons[0]!);
    expect(onSelectEvent).toHaveBeenCalledWith(carouselEvents[0]);
  });
});
