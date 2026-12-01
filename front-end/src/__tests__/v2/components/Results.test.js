import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppContext } from '../../../Contexts/AppContext';
import ResultsPage from '../../../v2/components/Results';

const renderResults = (queryMatchPage, players = [{ id: 1, first_name: 'Allison', last_name: 'Cheng' }]) => {
  render(
    <MemoryRouter>
      <AppContext.Provider
        value={{
          players,
          queryMatchPage,
        }}
      >
        <ResultsPage />
      </AppContext.Provider>
    </MemoryRouter>
  );
};

const resolvePage = (page) => new Promise(resolve => {
  setTimeout(() => resolve(page), 0);
});

const getNumberedPageButtons = () => Array.from(
  screen.getByLabelText('Results pages top').querySelectorAll('button:not([aria-label])')
);

const makeMatch = (id, lastEdit = '2025-09-10-12:00:00') => ({
  id,
  event: 'Singles',
  category: 'ranked',
  players: [1, 2],
  winners: [1],
  score: [21, 15, 21, 16, 0, 0],
  date_added: lastEdit,
  last_edit: lastEdit,
});

test('results season dropdown does not include 2024-2025 and keeps all time', async () => {
  const queryMatchPage = jest.fn(() => resolvePage({
    metadata: {
      recordCount: '51',
      pageCount: '3',
      recordsPerPage: '20',
    },
    records: [],
  }));

  renderResults(queryMatchPage);

  await screen.findByRole('button', { name: '2' });
  expect(queryMatchPage).toHaveBeenCalled();
  expect(screen.queryByRole('option', { name: '2024 - 2025' })).not.toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'ALL' })).toBeInTheDocument();
});

test('results renders numbered pagination from the selected time period count', async () => {
  const queryMatchPage = jest.fn(() => resolvePage({
    metadata: {
      recordCount: '225',
      pageCount: '5',
      recordsPerPage: '20',
    },
    records: [],
  }));

  renderResults(queryMatchPage);

  await waitFor(() => expect(screen.getByRole('button', { name: '5' })).toBeInTheDocument());
  expect(screen.getByLabelText('Results pages top')).toHaveClass('results-pagination');
  expect(screen.getByRole('button', { name: 'First page' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
  expect(screen.getByRole('button', { name: '1' })).toHaveClass('is-active');
  expect(screen.queryByRole('button', { name: '6' })).not.toBeInTheDocument();
});

test('results caps visible page numbers at five for long result sets', async () => {
  const queryMatchPage = jest.fn(() => resolvePage({
    metadata: {
      recordCount: '1150',
      pageCount: '23',
      recordsPerPage: '20',
    },
    records: [],
  }));

  renderResults(queryMatchPage);

  await screen.findByRole('button', { name: '5' });
  expect(getNumberedPageButtons().map(button => button.textContent)).toEqual(['1', '2', '3', '4', '5']);
  expect(screen.queryByRole('button', { name: '6' })).not.toBeInTheDocument();
});

test('results pagination uses a sliding five-page window', async () => {
  const queryMatchPage = jest.fn(() => resolvePage({
    metadata: {
      recordCount: '1150',
      pageCount: '23',
      recordsPerPage: '20',
    },
    records: [],
  }));

  renderResults(queryMatchPage);

  await screen.findByRole('button', { name: '5' });
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }));

  await waitFor(() => expect(queryMatchPage).toHaveBeenLastCalledWith(
    2,
    20,
    '2026-09-01',
    '2027-08-31',
    'all',
    'all',
  ));
  expect(getNumberedPageButtons().map(button => button.textContent)).toEqual(['1', '2', '3', '4', '5']);

  await userEvent.click(screen.getByRole('button', { name: '5' }));

  await waitFor(() => expect(queryMatchPage).toHaveBeenLastCalledWith(
    5,
    20,
    '2026-09-01',
    '2027-08-31',
    'all',
    'all',
  ));
  expect(getNumberedPageButtons().map(button => button.textContent)).toEqual(['3', '4', '5', '6', '7']);
});

test('results pagination shows the final five-page window near the end', async () => {
  const queryMatchPage = jest.fn(() => resolvePage({
    metadata: {
      recordCount: '1150',
      pageCount: '23',
      recordsPerPage: '20',
    },
    records: [],
  }));

  renderResults(queryMatchPage);

  await screen.findByRole('button', { name: '5' });
  await userEvent.click(screen.getByRole('button', { name: 'Last page' }));

  await waitFor(() => expect(queryMatchPage).toHaveBeenLastCalledWith(
    23,
    20,
    '2026-09-01',
    '2027-08-31',
    'all',
    'all',
  ));
  expect(getNumberedPageButtons().map(button => button.textContent)).toEqual(['19', '20', '21', '22', '23']);
});

test('clicking a results page fetches that page', async () => {
  const queryMatchPage = jest.fn(() => resolvePage({
    metadata: {
      recordCount: '125',
      pageCount: '7',
      recordsPerPage: '20',
    },
    records: [],
  }));

  renderResults(queryMatchPage);

  await waitFor(() => expect(screen.getByRole('button', { name: '3' })).toBeInTheDocument());
  await userEvent.click(screen.getByRole('button', { name: '3' }));

  await waitFor(() => expect(queryMatchPage).toHaveBeenLastCalledWith(
    3,
    20,
    '2026-09-01',
    '2027-08-31',
    'all',
    'all',
  ));
  expect(screen.getByRole('button', { name: '3' })).toHaveClass('is-active');
});

test('changing results season resets pagination to page one', async () => {
  const queryMatchPage = jest.fn(() => resolvePage({
    metadata: {
      recordCount: '125',
      pageCount: '7',
      recordsPerPage: '20',
    },
    records: [],
  }));

  renderResults(queryMatchPage);

  await waitFor(() => expect(screen.getByRole('button', { name: '3' })).toBeInTheDocument());
  await userEvent.click(screen.getByRole('button', { name: '3' }));
  await waitFor(() => expect(queryMatchPage).toHaveBeenLastCalledWith(
    3,
    20,
    '2026-09-01',
    '2027-08-31',
    'all',
    'all',
  ));

  await userEvent.selectOptions(screen.getAllByRole('combobox')[0], '2000-09-01,3000-09-01');

  await waitFor(() => expect(queryMatchPage).toHaveBeenLastCalledWith(
    1,
    20,
    '2000-09-01',
    '3000-09-01',
    'all',
    'all',
  ));
});

test('changing results event filter resets pagination to page one and refetches that event', async () => {
  const queryMatchPage = jest.fn(() => resolvePage({
    metadata: {
      recordCount: '125',
      pageCount: '7',
      recordsPerPage: '20',
    },
    records: [],
  }));

  renderResults(queryMatchPage);

  await waitFor(() => expect(screen.getByRole('button', { name: '3' })).toBeInTheDocument());
  await userEvent.click(screen.getByRole('button', { name: '3' }));
  await waitFor(() => expect(queryMatchPage).toHaveBeenLastCalledWith(
    3,
    20,
    '2026-09-01',
    '2027-08-31',
    'all',
    'all',
  ));

  await userEvent.selectOptions(screen.getAllByRole('combobox')[1], 'singles');

  await waitFor(() => expect(queryMatchPage).toHaveBeenLastCalledWith(
    1,
    20,
    '2026-09-01',
    '2027-08-31',
    'singles',
    'all',
  ));
});

test('results renders pagination above and below populated match lists', async () => {
  const queryMatchPage = jest.fn(() => resolvePage({
    metadata: {
      recordCount: '42',
      pageCount: '3',
      recordsPerPage: '20',
    },
    records: [makeMatch(1)],
  }));

  renderResults(queryMatchPage);

  await screen.findByText('WED SEP 10, 2025');
  expect(screen.getByLabelText('Results pages top')).toHaveClass('results-pagination');
  expect(screen.getByLabelText('Results pages bottom')).toHaveClass('results-pagination');

  await userEvent.click(within(screen.getByLabelText('Results pages bottom')).getByRole('button', { name: '2' }));

  await waitFor(() => expect(queryMatchPage).toHaveBeenLastCalledWith(
    2,
    20,
    '2026-09-01',
    '2027-08-31',
    'all',
    'all',
  ));
});

test('player and event filters combine, reset the page, and clear back to all players', async () => {
  const queryMatchPage = jest.fn((page, size, start, end, event, playerId) => resolvePage({
    metadata: { pageCount: playerId === 'all' ? '3' : '1', playerIds: [1, 2] },
    records: playerId === 'all' ? [] : [{ ...makeMatch(1), event: 'Mixed' }],
  }));
  renderResults(queryMatchPage, [
    { id: 1, first_name: 'Allison', last_name: 'Cheng' },
    { id: 2, first_name: 'Liam', last_name: 'Zhang' },
  ]);
  await userEvent.click(await screen.findByRole('button', { name: '3' }));
  const playerFilter = screen.getByRole('combobox', { name: 'Match player' });
  await userEvent.type(playerFilter, 'zHaNg');
  expect(queryMatchPage).toHaveBeenLastCalledWith(3, 20, '2026-09-01', '2027-08-31', 'all', 'all');
  await userEvent.keyboard('{Enter}');
  expect(playerFilter).toHaveValue('Liam Zhang');
  await waitFor(() => expect(queryMatchPage).toHaveBeenLastCalledWith(1, 20, '2026-09-01', '2027-08-31', 'all', '2'));
  await waitFor(() => expect(screen.queryByRole('button', { name: '3' })).not.toBeInTheDocument());
  const requests = queryMatchPage.mock.calls.length;
  await userEvent.type(playerFilter, 'nobody');
  expect(screen.getByRole('status')).toHaveTextContent('No players found.');
  expect(queryMatchPage).toHaveBeenCalledTimes(requests);
  await userEvent.keyboard('{Escape}');
  expect(playerFilter).toHaveValue('Liam Zhang');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Match event' }), 'mixed');
  await waitFor(() => expect(queryMatchPage).toHaveBeenLastCalledWith(1, 20, '2026-09-01', '2027-08-31', 'mixed', '2'));
  expect(await screen.findByText('WED SEP 10, 2025')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Clear match player' }));
  await waitFor(() => expect(queryMatchPage).toHaveBeenLastCalledWith(1, 20, '2026-09-01', '2027-08-31', 'mixed', 'all'));
});

test('reselecting the current player or clearing an all-player search preserves results', async () => {
  const queryMatchPage = jest.fn(() => resolvePage({
    metadata: { pageCount: '1', playerIds: [1] },
    records: [makeMatch(1)],
  }));
  renderResults(queryMatchPage);
  await screen.findByText('WED SEP 10, 2025');
  const input = screen.getByRole('combobox', { name: 'Match player' });
  for (const name of ['All Players', 'Allison Cheng', 'Allison Cheng']) {
    await userEvent.click(input);
    await userEvent.click(screen.getByRole('option', { name }));
    await screen.findByText('WED SEP 10, 2025');
  }
  expect(queryMatchPage).toHaveBeenCalledTimes(2);
  await userEvent.click(screen.getByRole('button', { name: 'Clear match player' }));
  await screen.findByText('WED SEP 10, 2025');
  await userEvent.type(input, 'nobody');
  await userEvent.click(screen.getByRole('button', { name: 'Clear match player' }));
  expect(screen.getByText('WED SEP 10, 2025')).toBeInTheDocument();
  expect(queryMatchPage).toHaveBeenCalledTimes(3);
});

test('player options come from the full season, stay stable across filters, and reset with the season', async () => {
  const queryMatchPage = jest.fn((page, size, start, end, event, playerId) => resolvePage({
    metadata: { pageCount: '1', playerIds: start === '2026-09-01' ? [1, 2, 4] : start === '2025-09-01' ? [3, 4] : [] },
    records: [{ ...makeMatch(1), players: [1, 4] }],
  }));
  renderResults(queryMatchPage, [
    { id: 1, first_name: 'Allison', last_name: 'Cheng' },
    { id: 2, first_name: 'Liam', last_name: 'Zhang' },
    { id: 3, first_name: 'Jessica', last_name: 'Cheng' },
    { id: 4, first_name: 'Ivan', last_name: 'Cheng' },
  ]);
  const dropdown = screen.getByRole('combobox', { name: 'Match player' });
  await userEvent.click(dropdown);
  await screen.findByRole('option', { name: 'Liam Zhang' });
  expect(within(screen.getByRole('listbox')).getAllByRole('option').map(option => option.textContent)).toEqual(['All Players', 'Allison Cheng', 'Ivan Cheng', 'Liam Zhang']);
  await userEvent.click(screen.getByRole('option', { name: 'Liam Zhang' }));
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Match event' }), 'mixed');
  await userEvent.click(dropdown);
  expect(screen.getByRole('option', { name: 'Allison Cheng' })).toBeInTheDocument();
  expect(dropdown).toHaveValue('Liam Zhang');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Season' }), '2025-09-01,2026-08-31');
  await userEvent.click(dropdown);
  await screen.findByRole('option', { name: 'Jessica Cheng' });
  expect(screen.queryByRole('option', { name: 'Liam Zhang' })).not.toBeInTheDocument();
  expect(dropdown).toHaveValue('All Players');
  expect(queryMatchPage).toHaveBeenLastCalledWith(1, 20, '2025-09-01', '2026-08-31', 'mixed', 'all');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Season' }), '2023-09-01,2024-08-31');
  await userEvent.click(dropdown);
  await waitFor(() => expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(1));
});
