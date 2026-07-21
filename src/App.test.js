import { render, screen } from '@testing-library/react';
import App from './App';

// Smoke test — the previous test asserted CRA's default "learn react" link,
// which this app never rendered (it fails against the real App). This just
// confirms the shell mounts and the sidebar identifies the app.
//
// Exact (case-sensitive) match: the boot sequence overlay also renders text
// containing "ONGC GEOMIND" (all caps, as part of a longer boot line), so a
// case-insensitive query would match both and fail with "multiple elements".
test('renders the ONGC GeoMind sidebar', () => {
  render(<App />);
  const logo = screen.getByText('ONGC GeoMind');
  expect(logo).toBeInTheDocument();
});
