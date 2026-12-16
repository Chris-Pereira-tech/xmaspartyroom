import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useOutletContext } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CHRISTMAS_GAME_IDEAS } from '../data/gameIdeas';
import { useReducedMotionAndVisibility } from '../hooks/useReducedMotionAndVisibility';
import { getErrorMessage, supabase } from '../lib/supabase';
import type { Game, LeaderboardEntry, Score } from '../types/room';
import type { RoomOutletContext } from './RoomLayout';

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

function getRankBadge(rank: number, points: number): string {
  if (points <= 0 && rank > 1) return `#${rank}`;
  if (rank === 1) return '🥇 #1';
  if (rank === 2) return '🥈 #2';
  if (rank === 3) return '🥉 #3';
  return `#${rank}`;
}

export function GamesPage() {
  const { room, members, currentMember, reload } = useOutletContext<RoomOutletContext>();
  const { prefersReducedMotion } = useReducedMotionAndVisibility();

  const gameSelectId = useId();
  const memberSelectId = useId();
  const pointsInputId = useId();
  const noteInputId = useId();
  const customGameInputId = useId();

  const [games, setGames] = useState<Game[]>([]);
  const [scores, setScores] = useState<Score[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Score entry form
  const [selectedGameId, setSelectedGameId] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [pointsText, setPointsText] = useState('5');
  const [note, setNote] = useState('');
  const [scoreBusy, setScoreBusy] = useState(false);
  const [scoreError, setScoreError] = useState<string | null>(null);
  const [scoreStatus, setScoreStatus] = useState<string | null>(null);

  // Host game controls
  const [customGameName, setCustomGameName] = useState('');
  const [addingGame, setAddingGame] = useState(false);
  const [addingIdeaId, setAddingIdeaId] = useState<string | null>(null);
  const [gameError, setGameError] = useState<string | null>(null);
  const [renamingGameId, setRenamingGameId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [renameBusy, setRenameBusy] = useState(false);
  const [gameToDelete, setGameToDelete] = useState<Game | null>(null);
  const [deleteGameBusy, setDeleteGameBusy] = useState(false);
  const [deletingScoreId, setDeletingScoreId] = useState<string | null>(null);
  const [togglingAllowAll, setTogglingAllowAll] = useState(false);
  const [showIdeas, setShowIdeas] = useState(true);

  const isClosed = room.status === 'closed';
  const canAwardPoints = !isClosed && (currentMember.is_host || room.allow_all_scores);

  const fetchBoardData = useCallback(async () => {
    const [gamesRes, scoresRes, lbRes] = await Promise.all([
      supabase
        .from('games')
        .select('id, room_id, name, created_at')
        .eq('room_id', room.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('scores')
        .select('id, room_id, game_id, member_id, points, note, created_by, created_at')
        .eq('room_id', room.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('leaderboard')
        .select('room_id, member_id, display_name, is_host, total_points, rank')
        .eq('room_id', room.id)
        .order('rank', { ascending: true }),
    ]);

    if (gamesRes.error || scoresRes.error || lbRes.error) {
      setLoadError(
        getErrorMessage(
          gamesRes.error || scoresRes.error || lbRes.error,
          'Could not load games and leaderboard.'
        )
      );
      setLoading(false);
      return;
    }

    setLoadError(null);
    setGames((gamesRes.data ?? []) as Game[]);
    setScores((scoresRes.data ?? []) as Score[]);
    setLeaderboard((lbRes.data ?? []) as LeaderboardEntry[]);
    setLoading(false);
  }, [room.id]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [gamesRes, scoresRes, lbRes] = await Promise.all([
        supabase
          .from('games')
          .select('id, room_id, name, created_at')
          .eq('room_id', room.id)
          .order('created_at', { ascending: true }),
        supabase
          .from('scores')
          .select('id, room_id, game_id, member_id, points, note, created_by, created_at')
          .eq('room_id', room.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('leaderboard')
          .select('room_id, member_id, display_name, is_host, total_points, rank')
          .eq('room_id', room.id)
          .order('rank', { ascending: true }),
      ]);

      if (!active) return;

      if (gamesRes.error || scoresRes.error || lbRes.error) {
        setLoadError(
          getErrorMessage(
            gamesRes.error || scoresRes.error || lbRes.error,
            'Could not load games and leaderboard.'
          )
        );
        setLoading(false);
        return;
      }

      setLoadError(null);
      setGames((gamesRes.data ?? []) as Game[]);
      setScores((scoresRes.data ?? []) as Score[]);
      setLeaderboard((lbRes.data ?? []) as LeaderboardEntry[]);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [room.id]);

  useEffect(() => {
    const channel = supabase
      .channel(`games-board-${room.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'games', filter: `room_id=eq.${room.id}` },
        () => {
          void fetchBoardData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'scores', filter: `room_id=eq.${room.id}` },
        () => {
          void fetchBoardData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'members', filter: `room_id=eq.${room.id}` },
        () => {
          void fetchBoardData();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchBoardData, room.id]);

  const effectiveGameId = games.some((g) => g.id === selectedGameId)
    ? selectedGameId
    : games[0]?.id ?? '';
  const effectiveMemberId = members.some((m) => m.id === selectedMemberId)
    ? selectedMemberId
    : members[0]?.id ?? '';

  const memberNameById = useMemo(
    () => new Map(members.map((m) => [m.id, m.display_name])),
    [members]
  );
  const gameNameById = useMemo(
    () => new Map(games.map((g) => [g.id, g.name])),
    [games]
  );
  const existingGameNamesLower = useMemo(
    () => new Set(games.map((g) => g.name.trim().toLowerCase())),
    [games]
  );

  const perMemberGameBreakdown = useMemo(() => {
    const map = new Map<string, Map<string, number>>();
    for (const s of scores) {
      let byGame = map.get(s.member_id);
      if (!byGame) {
        byGame = new Map<string, number>();
        map.set(s.member_id, byGame);
      }
      byGame.set(s.game_id, (byGame.get(s.game_id) ?? 0) + s.points);
    }
    return map;
  }, [scores]);

  const handleToggleAllowAllScores = async (next: boolean) => {
    setTogglingAllowAll(true);
    setScoreError(null);
    const { error } = await supabase
      .from('rooms')
      .update({ allow_all_scores: next })
      .eq('id', room.id);
    setTogglingAllowAll(false);
    if (error) {
      setScoreError(getErrorMessage(error, 'Could not update score permission setting.'));
      return;
    }
    reload();
  };

  const handleAddGame = async (rawName: string, ideaId?: string) => {
    const trimmed = rawName.trim();
    setGameError(null);
    if (!trimmed || trimmed.length > 60) {
      setGameError('Game name must be between 1 and 60 characters.');
      return;
    }

    if (ideaId) setAddingIdeaId(ideaId);
    else setAddingGame(true);

    try {
      const { data, error } = await supabase
        .from('games')
        .insert({ room_id: room.id, name: trimmed })
        .select('id')
        .single();
      if (error) throw error;
      if (!ideaId) setCustomGameName('');
      if (data?.id) setSelectedGameId(data.id);
      await fetchBoardData();
    } catch (err) {
      setGameError(getErrorMessage(err, 'Could not add game.'));
    } finally {
      setAddingGame(false);
      setAddingIdeaId(null);
    }
  };

  const handleRenameGame = async (gameId: string) => {
    const trimmed = renameText.trim();
    setGameError(null);
    if (!trimmed || trimmed.length > 60) {
      setGameError('Game name must be between 1 and 60 characters.');
      return;
    }

    setRenameBusy(true);
    try {
      const { error } = await supabase
        .from('games')
        .update({ name: trimmed })
        .eq('id', gameId)
        .eq('room_id', room.id);
      if (error) throw error;
      setRenamingGameId(null);
      setRenameText('');
      await fetchBoardData();
    } catch (err) {
      setGameError(getErrorMessage(err, 'Could not rename game.'));
    } finally {
      setRenameBusy(false);
    }
  };

  const handleDeleteGame = async () => {
    if (!gameToDelete) return;
    setDeleteGameBusy(true);
    setGameError(null);
    try {
      const { error } = await supabase
        .from('games')
        .delete()
        .eq('id', gameToDelete.id)
        .eq('room_id', room.id);
      if (error) throw error;
      setGameToDelete(null);
      await fetchBoardData();
    } catch (err) {
      setGameError(getErrorMessage(err, 'Could not delete game.'));
      setGameToDelete(null);
    } finally {
      setDeleteGameBusy(false);
    }
  };

  const handleAwardPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    setScoreError(null);
    setScoreStatus(null);

    if (!effectiveGameId) {
      setScoreError('Add or select a game first.');
      return;
    }
    if (!effectiveMemberId) {
      setScoreError('Select a guest to award points to.');
      return;
    }

    const trimmedPoints = pointsText.trim();
    if (!/^-?\d+$/.test(trimmedPoints)) {
      setScoreError('Enter a whole integer for points (e.g. 5 or -5).');
      return;
    }
    const parsedPoints = Number.parseInt(trimmedPoints, 10);
    if (parsedPoints < -10000 || parsedPoints > 10000) {
      setScoreError('Points must be between -10000 and 10000.');
      return;
    }

    const trimmedNote = note.trim();
    if (trimmedNote.length > 140) {
      setScoreError('Note must be 140 characters or fewer.');
      return;
    }

    setScoreBusy(true);
    try {
      const { error } = await supabase.from('scores').insert({
        room_id: room.id,
        game_id: effectiveGameId,
        member_id: effectiveMemberId,
        points: parsedPoints,
        note: trimmedNote,
        created_by: currentMember.id,
      });
      if (error) throw error;

      const targetName = memberNameById.get(effectiveMemberId) ?? 'guest';
      setNote('');
      setScoreStatus(
        `${parsedPoints >= 0 ? '+' : ''}${parsedPoints} pts awarded to ${targetName}!`
      );
      await fetchBoardData();
    } catch (err) {
      setScoreError(getErrorMessage(err, 'Could not record points.'));
    } finally {
      setScoreBusy(false);
    }
  };

  const handleDeleteScore = async (scoreId: string) => {
    setDeletingScoreId(scoreId);
    setScoreError(null);
    setScoreStatus(null);
    try {
      const { error } = await supabase
        .from('scores')
        .delete()
        .eq('id', scoreId)
        .eq('room_id', room.id);
      if (error) throw error;
      setScoreStatus('Score entry removed.');
      await fetchBoardData();
    } catch (err) {
      setScoreError(getErrorMessage(err, 'Could not remove score entry.'));
    } finally {
      setDeletingScoreId(null);
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl border-2 border-white/85 bg-white/95 p-8 text-center shadow-lg">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#8b7fc7]/30 border-t-[#5b4b9a]" />
        <p className="mt-3 text-sm font-bold text-[#24194d]">Loading party scoreboard...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-3xl border-2 border-white/85 bg-white/95 p-7 text-center shadow-lg">
        <p className="text-sm font-semibold text-[#991b1b]">{loadError}</p>
        <button
          type="button"
          onClick={() => void fetchBoardData()}
          className="font-condensed mt-4 min-h-[42px] cursor-pointer rounded-full bg-[#5b4b9a] px-5 py-2 text-xs font-bold tracking-wider text-white uppercase"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Live Leaderboard */}
      <section
        aria-labelledby="leaderboard-heading"
        className="rounded-3xl border-2 border-white/85 bg-white/95 p-5 shadow-lg sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-condensed text-xs font-semibold tracking-widest text-[#2f6b4f] uppercase">
              Live Standings
            </p>
            <h2 id="leaderboard-heading" className="font-script text-2xl text-[#24194d] sm:text-3xl">
              Party Leaderboard
            </h2>
          </div>
          <span className="rounded-full bg-[#f7f4fc] px-3 py-1 text-xs font-bold text-[#5b4b9a]">
            Tap a player for per-game breakdown
          </span>
        </div>

        {leaderboard.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-[#f7f4fc] p-4 text-sm text-[#4a3b86]">
            No guests found in this room yet.
          </p>
        ) : (
          <ol className="mt-4 space-y-2.5">
            {leaderboard.map((entry) => {
              const breakdownMap = perMemberGameBreakdown.get(entry.member_id);
              const breakdownRows = breakdownMap
                ? Array.from(breakdownMap.entries()).map(([gid, pts]) => ({
                    gameId: gid,
                    gameName: gameNameById.get(gid) ?? 'Game',
                    points: pts,
                  }))
                : [];
              const isMe = entry.member_id === currentMember.id;
              const isTopThree = entry.rank <= 3 && entry.total_points > 0;

              return (
                <motion.li
                  key={entry.member_id}
                  layout="position"
                  transition={{ duration: prefersReducedMotion ? 0 : 0.35, ease: 'easeOut' }}
                >
                  <details
                    className={`group rounded-2xl border transition ${
                      isTopThree
                        ? 'border-[#ffc96b] bg-gradient-to-r from-[#fff9eb] to-white'
                        : isMe
                        ? 'border-[#5b4b9a]/45 bg-[#f7f4fc]'
                        : 'border-[#8b7fc7]/25 bg-white'
                    }`}
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`font-condensed inline-flex min-w-[3.1rem] shrink-0 items-center justify-center rounded-full px-2.5 py-1 text-xs font-bold tracking-wider uppercase ${
                            isTopThree
                              ? 'bg-[#ffc96b] text-[#24194d]'
                              : 'bg-[#f1ecf9] text-[#5b4b9a]'
                          }`}
                        >
                          {getRankBadge(entry.rank, entry.total_points)}
                        </span>
                        <span className="truncate font-bold text-[#24194d]">
                          {entry.display_name}
                          {isMe && (
                            <span className="ml-1.5 text-xs font-semibold text-[#5b4b9a]">
                              (you)
                            </span>
                          )}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-base font-extrabold text-[#24194d]">
                          {entry.total_points} pts
                        </span>
                        <span
                          aria-hidden="true"
                          className="text-xs font-bold text-[#5b4b9a] transition-transform group-open:rotate-180"
                        >
                          ▾
                        </span>
                      </div>
                    </summary>

                    <div className="border-t border-[#8b7fc7]/15 px-4 py-3 text-sm">
                      {breakdownRows.length === 0 ? (
                        <p className="text-xs text-[#5b4b9a]">No points recorded yet.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {breakdownRows.map((row) => (
                            <li
                              key={row.gameId}
                              className="flex items-center justify-between gap-2 text-xs font-semibold text-[#3b2d73]"
                            >
                              <span className="truncate">{row.gameName}</span>
                              <span className="font-mono font-bold text-[#24194d]">
                                {row.points >= 0 ? '+' : ''}
                                {row.points} pts
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </details>
                </motion.li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Award Points Form */}
      <section className="rounded-3xl border-2 border-white/85 bg-white/95 p-5 shadow-lg sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-condensed text-xs font-semibold tracking-widest text-[#5b4b9a] uppercase">
              Scorekeeper
            </p>
            <h2 className="font-script text-2xl text-[#24194d]">Award Points</h2>
          </div>

          {currentMember.is_host && !isClosed && (
            <label className="flex cursor-pointer items-center gap-2 rounded-full border border-[#8b7fc7]/35 bg-[#f7f4fc] px-3.5 py-1.5 text-xs font-bold text-[#24194d]">
              <input
                type="checkbox"
                disabled={togglingAllowAll}
                checked={room.allow_all_scores}
                onChange={(e) => void handleToggleAllowAllScores(e.target.checked)}
                className="h-4 w-4 accent-[#2f6b4f]"
              />
              <span>Let all players add scores</span>
            </label>
          )}
        </div>

        {isClosed ? (
          <p className="mt-3 rounded-2xl bg-[#fff8e6] px-4 py-3 text-sm font-semibold text-[#8a5a00]">
            This room is closed. Final scores are locked.
          </p>
        ) : !canAwardPoints ? (
          <p className="mt-3 rounded-2xl bg-[#f7f4fc] px-4 py-3 text-sm text-[#4a3b86]">
            Only the host can award points right now (the host can enable &ldquo;Let all players add scores&rdquo; anytime).
          </p>
        ) : games.length === 0 ? (
          <p className="mt-3 rounded-2xl bg-[#fff8e6] px-4 py-3 text-sm font-semibold text-[#8a5a00]">
            Add at least one game below (or tap one of the 10 Christmas party game ideas) before awarding points.
          </p>
        ) : (
          <form onSubmit={handleAwardPoints} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={gameSelectId}
                  className="mb-1 block text-xs font-bold text-[#24194d] uppercase"
                >
                  Game
                </label>
                <select
                  id={gameSelectId}
                  value={effectiveGameId}
                  onChange={(e) => setSelectedGameId(e.target.value)}
                  className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/50 bg-white px-3 py-2 text-[#24194d]"
                >
                  {games.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={memberSelectId}
                  className="mb-1 block text-xs font-bold text-[#24194d] uppercase"
                >
                  Guest
                </label>
                <select
                  id={memberSelectId}
                  value={effectiveMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/50 bg-white px-3 py-2 text-[#24194d]"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.display_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={pointsInputId}
                  className="mb-1 block text-xs font-bold text-[#24194d] uppercase"
                >
                  Points (Integer)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id={pointsInputId}
                    type="number"
                    step={1}
                    min={-10000}
                    max={10000}
                    required
                    value={pointsText}
                    onChange={(e) => setPointsText(e.target.value)}
                    className="xmas-input w-28 rounded-2xl border-2 border-[#8b7fc7]/50 bg-white px-3 py-2 font-mono font-bold text-[#24194d]"
                  />
                  {['1', '3', '5', '10', '-5'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPointsText(preset)}
                      className={`font-condensed min-h-[38px] cursor-pointer rounded-full border px-3 text-xs font-bold uppercase transition ${
                        pointsText === preset
                          ? 'border-[#5b4b9a] bg-[#5b4b9a] text-white'
                          : 'border-[#8b7fc7]/40 bg-[#f7f4fc] text-[#3b2d73] hover:bg-[#ede7f9]'
                      }`}
                    >
                      {Number(preset) > 0 ? `+${preset}` : preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor={noteInputId}
                  className="mb-1 block text-xs font-bold text-[#24194d] uppercase"
                >
                  Optional Note
                </label>
                <input
                  id={noteInputId}
                  type="text"
                  maxLength={140}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Best festive dance"
                  className="xmas-input w-full rounded-2xl border-2 border-[#8b7fc7]/50 bg-white px-4 py-2 text-[#24194d]"
                />
              </div>
            </div>

            {scoreError && (
              <p role="alert" className="text-sm font-semibold text-[#b91c1c]">
                {scoreError}
              </p>
            )}
            {scoreStatus && (
              <p role="status" aria-live="polite" className="text-sm font-semibold text-[#2f6b4f]">
                {scoreStatus}
              </p>
            )}

            <button
              type="submit"
              disabled={scoreBusy}
              className="font-condensed min-h-[46px] cursor-pointer rounded-full border-2 border-white bg-[#2f6b4f] px-6 py-2 text-sm font-bold tracking-wider text-white uppercase shadow transition hover:bg-[#25573f] disabled:opacity-60"
            >
              {scoreBusy ? 'Saving...' : 'Award Points'}
            </button>
          </form>
        )}
      </section>

      {/* Active Games & Host Controls */}
      <section className="rounded-3xl border-2 border-white/85 bg-white/95 p-5 shadow-lg sm:p-6">
        <h2 className="font-script text-2xl text-[#24194d]">Games in This Room</h2>

        {currentMember.is_host && !isClosed && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAddGame(customGameName);
            }}
            className="mt-3 flex flex-col gap-2 sm:flex-row"
          >
            <label htmlFor={customGameInputId} className="sr-only">
              New game name
            </label>
            <input
              id={customGameInputId}
              type="text"
              maxLength={60}
              value={customGameName}
              onChange={(e) => setCustomGameName(e.target.value)}
              placeholder="Add custom game (e.g. Elf Trivia)"
              className="xmas-input flex-1 rounded-2xl border-2 border-[#8b7fc7]/50 bg-white px-4 py-2 text-[#24194d]"
            />
            <button
              type="submit"
              disabled={addingGame}
              className="font-condensed min-h-[48px] shrink-0 cursor-pointer rounded-full border-2 border-white bg-[#5b4b9a] px-6 py-2 text-sm font-bold tracking-wider text-white uppercase shadow transition hover:bg-[#493b82] disabled:opacity-60"
            >
              {addingGame ? 'Adding...' : 'Add Game'}
            </button>
          </form>
        )}

        {gameError && (
          <p role="alert" className="mt-2 text-sm font-semibold text-[#b91c1c]">
            {gameError}
          </p>
        )}

        {games.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-[#f7f4fc] px-4 py-3 text-sm text-[#5b4b9a]">
            No games added yet.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {games.map((game) => {
              const isRenaming = renamingGameId === game.id;
              return (
                <li
                  key={game.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#8b7fc7]/25 bg-[#f7f4fc] px-4 py-2.5"
                >
                  {isRenaming ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleRenameGame(game.id);
                      }}
                      className="flex flex-1 flex-wrap items-center gap-2"
                    >
                      <input
                        type="text"
                        maxLength={60}
                        autoFocus
                        value={renameText}
                        onChange={(e) => setRenameText(e.target.value)}
                        aria-label="Rename game"
                        className="min-h-[40px] flex-1 rounded-xl border-2 border-[#5b4b9a]/50 bg-white px-3 py-1 text-sm font-bold text-[#24194d]"
                      />
                      <button
                        type="submit"
                        disabled={renameBusy}
                        className="font-condensed min-h-[38px] cursor-pointer rounded-full bg-[#2f6b4f] px-4 text-xs font-bold tracking-wider text-white uppercase"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingGameId(null);
                          setRenameText('');
                        }}
                        className="font-condensed min-h-[38px] cursor-pointer rounded-full border border-[#8b7fc7]/45 bg-white px-3.5 text-xs font-bold tracking-wider text-[#3b2d73] uppercase"
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <>
                      <span className="font-bold text-[#24194d]">{game.name}</span>
                      {currentMember.is_host && !isClosed && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingGameId(game.id);
                              setRenameText(game.name);
                            }}
                            className="font-condensed min-h-[34px] cursor-pointer rounded-full border border-[#8b7fc7]/40 bg-white px-3 text-xs font-bold tracking-wider text-[#5b4b9a] uppercase hover:bg-[#ede7f9]"
                          >
                            Rename
                          </button>
                          <button
                            type="button"
                            onClick={() => setGameToDelete(game)}
                            className="font-condensed min-h-[34px] cursor-pointer rounded-full border border-[#d6403f]/40 bg-white px-3 text-xs font-bold tracking-wider text-[#b91c1c] uppercase hover:bg-[#fff2f2]"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Seeded 10 Christmas Party Game Ideas */}
      <section className="rounded-3xl border-2 border-white/85 bg-white/95 p-5 shadow-lg sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-condensed text-xs font-semibold tracking-widest text-[#d6403f] uppercase">
              Quick Ideas
            </p>
            <h2 className="font-script text-2xl text-[#24194d]">
              10 Christmas Party Game Ideas
            </h2>
          </div>
          <button
            type="button"
            aria-expanded={showIdeas}
            onClick={() => setShowIdeas((v) => !v)}
            className="font-condensed min-h-[38px] cursor-pointer rounded-full border border-[#8b7fc7]/40 bg-[#f7f4fc] px-4 text-xs font-bold tracking-wider text-[#5b4b9a] uppercase"
          >
            {showIdeas ? 'Hide Ideas' : 'Show Ideas'}
          </button>
        </div>

        {showIdeas && (
          <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {CHRISTMAS_GAME_IDEAS.map((idea) => {
              const alreadyAdded = existingGameNamesLower.has(idea.name.toLowerCase());
              const isAddingThis = addingIdeaId === idea.id;
              return (
                <li
                  key={idea.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[#8b7fc7]/25 bg-[#faf8fe] p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-[#24194d]">{idea.name}</h3>
                      <span className="text-[11px] font-bold text-[#5b4b9a]">
                        {idea.players} · {idea.duration}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#4a3b86]">{idea.rules}</p>
                  </div>

                  {currentMember.is_host && !isClosed && (
                    <div>
                      <button
                        type="button"
                        disabled={alreadyAdded || isAddingThis}
                        onClick={() => void handleAddGame(idea.name, idea.id)}
                        className={`font-condensed min-h-[36px] cursor-pointer rounded-full px-4 py-1 text-xs font-bold tracking-wider uppercase transition ${
                          alreadyAdded
                            ? 'bg-[#eef8f2] text-[#2f6b4f] cursor-default'
                            : 'border border-white bg-[#5b4b9a] text-white shadow hover:bg-[#493b82]'
                        }`}
                      >
                        {alreadyAdded
                          ? 'Added to Room'
                          : isAddingThis
                          ? 'Adding...'
                          : '+ Add to Room'}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Score Audit List (Undo / Delete for Host) */}
      <section className="rounded-3xl border-2 border-white/85 bg-white/95 p-5 shadow-lg sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-condensed text-xs font-semibold tracking-widest text-[#5b4b9a] uppercase">
              Audit Log
            </p>
            <h2 className="font-script text-2xl text-[#24194d]">Recent Score Entries</h2>
          </div>

          {currentMember.is_host && !isClosed && scores.length > 0 && (
            <button
              type="button"
              disabled={deletingScoreId === scores[0].id}
              onClick={() => void handleDeleteScore(scores[0].id)}
              className="font-condensed min-h-[38px] cursor-pointer rounded-full border border-[#d6403f]/45 bg-[#fff2f2] px-4 text-xs font-bold tracking-wider text-[#b91c1c] uppercase hover:bg-[#ffe4e4] disabled:opacity-60"
            >
              {deletingScoreId === scores[0].id ? 'Undoing...' : 'Undo Last Entry'}
            </button>
          )}
        </div>

        {scores.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-[#f7f4fc] px-4 py-3 text-sm text-[#5b4b9a]">
            No points awarded yet. Play a game and start scoring!
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {scores.slice(0, 30).map((entry) => {
              const targetName = memberNameById.get(entry.member_id) ?? 'Guest';
              const authorName = memberNameById.get(entry.created_by) ?? 'Host';
              const gameName = gameNameById.get(entry.game_id) ?? 'Game';
              return (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#8b7fc7]/20 bg-white px-4 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#24194d]">
                      <span
                        className={`mr-1.5 font-mono font-extrabold ${
                          entry.points >= 0 ? 'text-[#2f6b4f]' : 'text-[#d6403f]'
                        }`}
                      >
                        {entry.points >= 0 ? '+' : ''}
                        {entry.points}
                      </span>
                      to <span className="font-bold">{targetName}</span> · {gameName}
                    </p>
                    <p className="text-xs text-[#5b4b9a]">
                      {entry.note ? `"${entry.note}" · ` : ''}
                      by {authorName} · {formatRelativeTime(entry.created_at)}
                    </p>
                  </div>

                  {currentMember.is_host && !isClosed && (
                    <button
                      type="button"
                      disabled={deletingScoreId === entry.id}
                      onClick={() => void handleDeleteScore(entry.id)}
                      className="font-condensed min-h-[34px] shrink-0 cursor-pointer rounded-full border border-[#d6403f]/40 bg-white px-3 text-xs font-bold tracking-wider text-[#b91c1c] uppercase hover:bg-[#fff2f2] disabled:opacity-55"
                    >
                      {deletingScoreId === entry.id ? 'Removing...' : 'Delete'}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={gameToDelete !== null}
        destructive
        busy={deleteGameBusy}
        title={gameToDelete ? `Delete "${gameToDelete.name}"?` : 'Delete game?'}
        description="Deleting a game also removes all score entries recorded under that game."
        confirmLabel="Delete Game"
        onConfirm={() => void handleDeleteGame()}
        onCancel={() => {
          if (!deleteGameBusy) setGameToDelete(null);
        }}
      />
    </div>
  );
}
