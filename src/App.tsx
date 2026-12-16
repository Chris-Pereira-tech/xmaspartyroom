import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { PageShell } from './components/PageShell';
import { CreateRoomPage } from './pages/CreateRoomPage';
import { GamesPage } from './pages/GamesPage';
import { HostSettingsPage } from './pages/HostSettingsPage';
import { JoinRoomPage } from './pages/JoinRoomPage';
import { LandingPage } from './pages/LandingPage';
import { RoomLayout } from './pages/RoomLayout';
import { RoomLobbyPage } from './pages/RoomLobbyPage';
import { RoomPlaceholderPage } from './pages/RoomPlaceholderPage';
import { SecretSantaPage } from './pages/SecretSantaPage';

function NotFoundPage() {
  return (
    <PageShell>
      <div className="mx-auto max-w-md rounded-3xl border-2 border-white/85 bg-white/95 p-7 text-center shadow-xl">
        <h1 className="font-script text-3xl text-[#24194d]">Page Not Found</h1>
        <p className="mt-2 text-sm text-[#4a3b86]">
          That sleigh trail doesn&apos;t exist. Head back home to create or join a room.
        </p>
        <Link
          to="/"
          className="font-condensed mt-5 inline-flex min-h-[44px] items-center rounded-full border-2 border-white bg-[#5b4b9a] px-6 py-2 text-sm font-bold tracking-wider text-white uppercase shadow"
        >
          Back to Home
        </Link>
      </div>
    </PageShell>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/create" element={<CreateRoomPage />} />
        <Route path="/join" element={<JoinRoomPage />} />
        <Route path="/r/:code" element={<RoomLayout />}>
          <Route index element={<RoomLobbyPage />} />
          <Route path="santa" element={<SecretSantaPage />} />
          <Route path="games" element={<GamesPage />} />
          <Route
            path="gallery"
            element={
              <RoomPlaceholderPage
                title="Shared Photo Album"
                phaseLabel="Phase 4"
                description="Compressed photo uploads, lightbox, slideshow, and ZIP album download arrive in Phase 4."
              />
            }
          />
          <Route path="host" element={<HostSettingsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
