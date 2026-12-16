import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { JoinRoomForm } from '../components/JoinRoomForm';
import { PageShell } from '../components/PageShell';
import { ensureAnonymousSession } from '../lib/supabase';

export function JoinRoomPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCode = searchParams.get('code') ?? '';

  useEffect(() => {
    document.title = 'Join Room — Xmas Room';
    void ensureAnonymousSession().catch(() => {
      // Handled on submit if not configured
    });
  }, []);

  return (
    <PageShell
      rightSlot={
        <Link
          to="/create"
          className="font-condensed inline-flex min-h-[40px] items-center rounded-full border border-white/80 bg-[#5b4b9a]/90 px-4 py-1.5 text-xs font-bold tracking-wider text-white uppercase shadow transition hover:bg-[#493b82]"
        >
          Create a Room
        </Link>
      }
    >
      <JoinRoomForm
        initialCode={initialCode}
        onSuccess={(code) => {
          navigate(`/r/${code}`);
        }}
      />
    </PageShell>
  );
}
