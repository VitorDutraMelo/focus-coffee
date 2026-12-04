import { act, render, screen, fireEvent } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import App from './App';
import { closeDb, loadState } from './storage/db';

beforeAll(() => {
  // jsdom lacks these browser APIs
  window.scrollTo = () => undefined;
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never;
});

beforeEach(async () => {
  await closeDb();
  globalThis.indexedDB = new IDBFactory();
  window.location.hash = '';
});

describe('App', () => {
  it('runs onboarding once and persists the new café', async () => {
    Object.defineProperty(navigator, 'languages', { value: ['en-GB'], configurable: true });
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Let’s brew' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Next' })); // language
    fireEvent.change(await screen.findByPlaceholderText('Your name'), { target: { value: 'Ana' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(await screen.findByRole('button', { name: /Leo/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.change(await screen.findByPlaceholderText('e.g. The Cozy Bean'), { target: { value: 'Bean There' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Open my café' }));

    expect((await screen.findAllByText('Bean There')).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /Start Focus/ }).length).toBeGreaterThan(0);

    // wait for the save queue, then check IndexedDB
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });
    const saved = await loadState();
    expect(saved.state).toMatchObject({ onboarded: true, profile: { name: 'Ana', cafeName: 'Bean There', characterId: 'leo' } });
  });
});
