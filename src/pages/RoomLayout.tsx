import { useEffect } from 'react';
import { Link, NavLink, Outlet, useParams } from 'react-router-dom';
import { JoinRoomForm } from '../components/JoinRoomForm';
import { PageShell } from '../components/PageShell';
import { useRoomSession } from '../hooks/useRoomSession';
import type { Member, Room } from '../types/room';

export interface RoomOutletContext {
  room: Room;
  members: Member[];
  currentMember: Member;
  userId: string;
  reload: () => void;
}

export function RoomLayout() {
  const { code } = useParams<{ code: string }>();
  const { state, reload } = useRoomSession(code);

  useEffect(() => {
    if (state.status === 'ready') {
      document.title = `${state.room.name} (${state.room.code}) — Xmas Room`;
    } else if (state.status === 'needs-join') {
      document.title = `Join ${state.preview.name} — Xmas Room`;
    } else {
      document.title = 'Xmas Room';
    }
  }, [state]);

  if (state.status === 'loading') {
    return (
      <PageShell>
        <div className="mx-auto max-w-2xl rounded-3xl border-2 border-white/80 bg-white/90 p-8 text-center shadow-xl">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#8b7fc7]/30 border-t-[#5b4b9a]" />
          <p className="mt-4 text-base font-bold text-[#24194d]">Opening holiday room...</p>
          <p className="mt-1 text-sm text-[#5b4b9a]">Connecting your guest session</p>
        </div>
      </PageShell>
    );
  }

  if (state.status === 'invalid-code' || state.status === 'not-found') {
    return (
      <PageShell>
        <div className="mx-auto max-w-md rounded-3xl border-2 border-white/85 bg-white/95 p-7 text-center shadow-xl">
          <h1 className="font-script text-3xl text-[#24194d]">Room Not Found</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4a3b86]">
            {state.status === 'invalid-code'
              ? state.message
              : `We couldn't find a room with code "${state.code}". Check with your host or enter another code.`}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/join"
              className="font-condensed inline-flex min-h-[44px] items-center rounded-full border-2 border-white bg-[#2f6b4f] px-5 py-2 text-sm font-bold tracking-wider text-white uppercase shadow"
            >
              Try Another Code
            </Link>
            <Link
              to="/create"
              className="font-condensed inline-flex min-h-[44px] items-center rounded-full border border-[#8b7fc7]/45 bg-white px-5 py-2 text-sm font-bold tracking-wider text-[#5b4b9a] uppercase"
            >
              Create a Room
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  if (state.status === 'error') {
    return (
      <PageShell>
        <div className="mx-auto max-w-md rounded-3xl border-2 border-white/85 bg-white/95 p-7 text-center shadow-xl">
          <h1 className="font-script text-3xl text-[#24194d]">Connection Hiccup</h1>
          <p className="mt-2 text-sm text-[#991b1b]">{state.message}</p>
          <button
            type="button"
            onClick={reload}
            className="font-condensed mt-5 min-h-[44px] cursor-pointer rounded-full border-2 border-white bg-[#5b4b9a] px-6 py-2 text-sm font-bold tracking-wider text-white uppercase shadow"
          >
            Retry
          </button>
        </div>
      </PageShell>
    );
  }

  if (state.status === 'needs-join') {
    return (
      <PageShell
        rightSlot={
          <Link
            to="/join"
            className="font-condensed inline-flex min-h-[40px] items-center rounded-full border border-white/80 bg-[#5b4b9a]/90 px-4 py-1.5 text-xs font-bold tracking-wider text-white uppercase shadow"
          >
            Other Room
          </Link>
        }
      >
        <JoinRoomForm
          initialCode={state.code}
          lockCode
          title={`Join ${state.preview.name}`}
          subtitle="You aren't checked into this room on this browser yet. Pick a name & 4-digit PIN (or enter your existing name & PIN to recover)."
          onSuccess={() => reload()}
        />
      </PageShell>
    );
  }

  const { room, members, currentMember, userId } = state;
  const basePath = `/r/${room.code}`;

  const navItems = [
    { to: basePath, label: 'Lobby', end: true },
    { to: `${basePath}/santa`, label: 'Secret Santa', end: false },
    { to: `${basePath}/games`, label: 'Games', end: false },
    { to: `${basePath}/gallery`, label: 'Photos', end: false },
    ...(currentMember.is_host ? [{ to: `${basePath}/host`, label: 'Host', end: false }] : []),
  ];

  return (
    <PageShell
      rightSlot={
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full border border-white/75 bg-white/85 px-3 py-1 text-xs font-bold text-[#24194d] sm:inline-flex">
            {currentMember.display_name}
            {currentMember.is_host ? ' · Host' : ''}
          </span>
          <span className="rounded-full border border-white/80 bg-[#24194d]/90 px-3 py-1 font-mono text-xs font-bold tracking-widest text-[#ffc96b] shadow">
            {room.code}
          </span>
        </div>
      }
    >
      {/* Room Header + Navigation Pills */}
      <section className="mb-5 rounded-3xl border-2 border-white/85 bg-white/92 p-4 shadow-[0_14px_40px_rgba(36,25,77,0.22)] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-script truncate text-2xl text-[#24194d] sm:text-3xl">
                {room.name}
              </h1>
              <span
                className={`font-condensed rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wider uppercase ${
                  room.status === 'lobby'
                    ? 'bg-[#eef8f2] text-[#2f6b4f]'
                    : room.status === 'drawn'
                    ? 'bg-[#fff5dc] text-[#8a5a00]'
                    : 'bg-[#f3eefc] text-[#5b4b9a]'
                }`}
              >
                {room.status === 'lobby'
                  ? 'Lobby'
                  : room.status === 'drawn'
                  ? 'Drawn'
                  : 'Closed'}
              </span>
            </div>
            <p className="mt-0.5 text-xs font-semibold text-[#5b4b9a] sm:hidden">
              Signed in as {currentMember.display_name}
              {currentMember.is_host ? ' (Host)' : ''}
            </p>
          </div>
        </div>

        <nav
          aria-label="Room sections"
          className="mt-4 flex flex-wrap gap-2 border-t border-[#8b7fc7]/20 pt-3"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `font-condensed inline-flex min-h-[40px] items-center rounded-full px-4 py-1.5 text-xs font-bold tracking-wider uppercase transition sm:text-sm ${
                  isActive
                    ? 'border-2 border-white bg-[#5b4b9a] text-white shadow'
                    : 'border border-[#8b7fc7]/35 bg-[#f7f4fc] text-[#3b2d73] hover:bg-[#ede7f9]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </section>

      <Outlet
        context={
          {
            room,
            members,
            currentMember,
            userId,
            reload,
          } satisfies RoomOutletContext
        }
      />
    </PageShell>
  );
}
