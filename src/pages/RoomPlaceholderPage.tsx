import { Link, useOutletContext } from 'react-router-dom';
import type { RoomOutletContext } from './RoomLayout';

interface RoomPlaceholderPageProps {
  title: string;
  phaseLabel: string;
  description: string;
}

export function RoomPlaceholderPage({
  title,
  phaseLabel,
  description,
}: RoomPlaceholderPageProps) {
  const { room } = useOutletContext<RoomOutletContext>();

  return (
    <div className="rounded-3xl border-2 border-white/85 bg-white/95 p-6 text-center shadow-lg sm:p-8">
      <span className="font-condensed inline-block rounded-full bg-[#f3eefc] px-3 py-1 text-xs font-bold tracking-wider text-[#5b4b9a] uppercase">
        {phaseLabel}
      </span>
      <h2 className="font-script mt-2 text-3xl text-[#24194d]">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#4a3b86]">
        {description}
      </p>
      <Link
        to={`/r/${room.code}`}
        className="font-condensed mt-5 inline-flex min-h-[44px] items-center rounded-full border-2 border-white bg-[#5b4b9a] px-6 py-2 text-sm font-bold tracking-wider text-white uppercase shadow"
      >
        Back to Lobby
      </Link>
    </div>
  );
}
