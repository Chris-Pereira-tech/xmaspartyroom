import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { formatPartyDateTime, getPartyCountdown } from '../lib/roomValidation';
import type { RoomOutletContext } from './RoomLayout';

export function RoomLobbyPage() {
  const { room, members, currentMember } = useOutletContext<RoomOutletContext>();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copyFeedback, setCopyFeedback] = useState<{
    kind: 'idle' | 'copied' | 'failed';
    text: string;
  }>({ kind: 'idle', text: '' });
  const copyTimerRef = useRef<number | null>(null);
  const lastAnnouncementRef = useRef('');

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const countdown = getPartyCountdown(room.event_at, nowMs);
  const inviteUrl = `${window.location.origin}/r/${room.code}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `Join "${room.name}" on Xmas Room! Code: ${room.code}\n${inviteUrl}`
  )}`;

  const handleCopyInvite = async () => {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    let kind: 'copied' | 'failed' = 'copied';
    let text = 'Link copied!';
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      kind = 'failed';
      text = 'Copy failed';
    }
    if (text === lastAnnouncementRef.current) {
      text += '\u00A0';
    }
    lastAnnouncementRef.current = text;
    setCopyFeedback({ kind, text });
    copyTimerRef.current = window.setTimeout(() => {
      setCopyFeedback({ kind: 'idle', text: '' });
    }, 2400);
  };

  return (
    <div className="space-y-5">
      {room.status === 'closed' && (
        <div
          role="status"
          className="rounded-3xl border-2 border-[#ffc96b] bg-[#fff8e6] p-4 text-sm font-semibold text-[#24194d] shadow"
        >
          This room is closed and read-only. You can still browse the shared photo album and final leaderboard!
        </div>
      )}

      {/* Party Details + Countdown Card */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-5">
        <div className="rounded-3xl border-2 border-white/85 bg-white/95 p-5 shadow-lg md:col-span-3">
          <p className="font-condensed text-xs font-semibold tracking-widest text-[#5b4b9a] uppercase">
            Party Details
          </p>
          <dl className="mt-3 space-y-2.5 text-sm">
            <div className="flex flex-wrap justify-between gap-2 border-b border-[#8b7fc7]/15 pb-2">
              <dt className="font-bold text-[#4a3b86]">When</dt>
              <dd className="font-semibold text-[#24194d]">{formatPartyDateTime(room.event_at)}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-b border-[#8b7fc7]/15 pb-2">
              <dt className="font-bold text-[#4a3b86]">Where</dt>
              <dd className="font-semibold text-[#24194d]">{room.venue || 'Venue TBD'}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="font-bold text-[#4a3b86]">Gift Budget</dt>
              <dd className="font-semibold text-[#24194d]">
                {room.gift_budget || 'No limit set'}
              </dd>
            </div>
          </dl>

          {/* Share Invite */}
          <div className="mt-5 rounded-2xl border border-[#8b7fc7]/30 bg-[#f7f4fc] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#4a3b86] uppercase">Invite Link</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#24194d]">
                  Code: {room.code}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="font-condensed min-h-[40px] cursor-pointer rounded-full border-2 border-white bg-[#5b4b9a] px-4 py-1.5 text-xs font-bold tracking-wider text-white uppercase shadow transition hover:bg-[#493b82]"
                >
                  Copy Link
                </button>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-condensed inline-flex min-h-[40px] items-center rounded-full border-2 border-white bg-[#2f6b4f] px-4 py-1.5 text-xs font-bold tracking-wider text-white uppercase shadow transition hover:bg-[#25573f]"
                >
                  WhatsApp
                </a>
              </div>
            </div>
            <p
              role="status"
              aria-live="polite"
              className={`mt-1.5 min-h-[1.25rem] text-xs font-bold transition-opacity ${
                copyFeedback.kind === 'idle'
                  ? 'opacity-0'
                  : copyFeedback.kind === 'copied'
                  ? 'text-[#2f6b4f] opacity-100'
                  : 'text-[#b91c1c] opacity-100'
              }`}
            >
              {copyFeedback.text}
            </p>
          </div>
        </div>

        {/* Countdown + Secret Santa Callout */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-white/85 bg-gradient-to-b from-[#5b4b9a] to-[#3f3177] p-5 text-white shadow-lg md:col-span-2">
          <div>
            <p className="font-condensed text-xs font-semibold tracking-widest text-[#ffc96b] uppercase">
              Countdown to Party
            </p>
            {countdown.isPast ? (
              <p className="font-script mt-2 text-2xl text-white">{countdown.label}</p>
            ) : (
              <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                {[
                  { label: 'Days', value: countdown.days },
                  { label: 'Hrs', value: countdown.hours },
                  { label: 'Min', value: countdown.minutes },
                  { label: 'Sec', value: countdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-2xl border border-white/20 bg-white/12 px-1.5 py-2.5"
                  >
                    <p className="font-mono text-xl font-extrabold text-[#ffc96b]">
                      {String(unit.value).padStart(2, '0')}
                    </p>
                    <p className="font-condensed text-[11px] tracking-wider text-white/85 uppercase">
                      {unit.label}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/25 bg-white/10 p-3.5">
            <p className="font-condensed text-xs font-bold tracking-wider text-[#ffc96b] uppercase">
              Secret Santa Status
            </p>
            <p className="mt-1 text-sm leading-snug text-white/95">
              {room.status === 'lobby'
                ? currentMember.is_host
                  ? 'Waiting for guests to join before you start the draw.'
                  : 'Waiting for the host to start the draw.'
                : room.status === 'drawn'
                ? 'Chits are ready on the table! Pick yours secretly.'
                : 'Room is closed.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {room.status === 'lobby' && currentMember.is_host ? (
                <Link
                  to={`/r/${room.code}/host`}
                  className="font-condensed inline-flex min-h-[40px] items-center rounded-full border-2 border-white bg-[#ffc96b] px-4 py-1.5 text-xs font-bold tracking-wider text-[#24194d] uppercase shadow"
                >
                  Host Controls &amp; Draw
                </Link>
              ) : (
                <Link
                  to={`/r/${room.code}/santa`}
                  className="font-condensed inline-flex min-h-[40px] items-center rounded-full border-2 border-white bg-[#d6403f] px-4 py-1.5 text-xs font-bold tracking-wider text-white uppercase shadow"
                >
                  Open Secret Santa
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Live Member List */}
      <section className="rounded-3xl border-2 border-white/85 bg-white/95 p-5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-condensed text-xs font-semibold tracking-widest text-[#5b4b9a] uppercase">
              Live Guest List
            </p>
            <h2 className="font-script text-2xl text-[#24194d]">
              {members.length} {members.length === 1 ? 'Guest' : 'Guests'} in Room
            </h2>
          </div>
          {room.status === 'lobby' && members.length < 3 && (
            <span className="rounded-full bg-[#fff5dc] px-3 py-1 text-xs font-bold text-[#8a5a00]">
              Need at least 3 guests for Secret Santa
            </span>
          )}
        </div>

        <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
          {members.map((member) => {
            const isMe = member.id === currentMember.id;
            return (
              <li
                key={member.id}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 ${
                  isMe
                    ? 'border-[#5b4b9a]/50 bg-[#f5f0ff]'
                    : 'border-[#8b7fc7]/25 bg-white'
                }`}
              >
                <span className="truncate font-bold text-[#24194d]">
                  {member.display_name}
                  {isMe && (
                    <span className="ml-1.5 text-xs font-semibold text-[#5b4b9a]">(you)</span>
                  )}
                </span>
                {member.is_host && (
                  <span className="font-condensed shrink-0 rounded-full bg-[#ffc96b] px-2.5 py-0.5 text-xs font-bold tracking-wider text-[#24194d] uppercase">
                    Host
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Quick Navigation Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link
          to={`/r/${room.code}/santa`}
          className="rounded-3xl border-2 border-white/85 bg-white/90 p-4 shadow transition hover:-translate-y-0.5 hover:bg-white"
        >
          <p className="font-condensed text-xs font-bold tracking-wider text-[#d6403f] uppercase">
            Secret Santa
          </p>
          <p className="mt-1 font-bold text-[#24194d]">Folded Chit Table</p>
          <p className="mt-0.5 text-xs text-[#4a3b86]">Pick your secret giftee</p>
        </Link>

        <Link
          to={`/r/${room.code}/games`}
          className="rounded-3xl border-2 border-white/85 bg-white/90 p-4 shadow transition hover:-translate-y-0.5 hover:bg-white"
        >
          <p className="font-condensed text-xs font-bold tracking-wider text-[#2f6b4f] uppercase">
            Games &amp; Points
          </p>
          <p className="mt-1 font-bold text-[#24194d]">Live Leaderboard</p>
          <p className="mt-0.5 text-xs text-[#4a3b86]">Track party games &amp; scores</p>
        </Link>

        <Link
          to={`/r/${room.code}/gallery`}
          className="rounded-3xl border-2 border-white/85 bg-white/90 p-4 shadow transition hover:-translate-y-0.5 hover:bg-white"
        >
          <p className="font-condensed text-xs font-bold tracking-wider text-[#5b4b9a] uppercase">
            Shared Album
          </p>
          <p className="mt-1 font-bold text-[#24194d]">Party Photo Gallery</p>
          <p className="mt-0.5 text-xs text-[#4a3b86]">Upload &amp; download memories</p>
        </Link>
      </section>
    </div>
  );
}
