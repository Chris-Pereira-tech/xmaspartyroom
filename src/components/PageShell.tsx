import { Link } from 'react-router-dom';
import { APP_CONFIG } from '../config/appConfig';

interface PageShellProps {
  children: React.ReactNode;
  rightSlot?: React.ReactNode;
}

/**
 * Simple, functional page wrapper reusing Xmas Room's winter dusk tokens,
 * typography, and pill buttons for app flows (/create, /join, /r/:code/*).
 */
export function PageShell({ children, rightSlot }: PageShellProps) {
  return (
    <div className="min-h-[100svh] w-full text-[#24194d]">
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-4 pt-5 pb-3 sm:px-6">
        <Link
          to="/"
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full border border-white/80 bg-[#5b4b9a]/90 px-4 py-1.5 text-white shadow-md backdrop-blur-md transition hover:bg-[#4e3f89]"
        >
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[#ffc96b] shadow-[0_0_8px_#ffc96b]"
          />
          <span className="font-script text-lg tracking-wide whitespace-nowrap">
            {APP_CONFIG.name}
          </span>
        </Link>

        <div className="flex items-center gap-2">{rightSlot}</div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 pt-3 pb-14 sm:px-6">{children}</main>
    </div>
  );
}
