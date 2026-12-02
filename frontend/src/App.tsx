import { useEffect } from 'react';
import { useTutorSpeechSync } from './hooks/useTutorSpeechSync';
import { AppShell } from './layout/AppShell';
import { ArenaPage } from './pages/ArenaPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExplorerPage } from './pages/ExplorerPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { PuzzleLabPage } from './pages/PuzzleLabPage';
import { ScenariosPage } from './pages/ScenariosPage';
import { SettingsPage } from './pages/SettingsPage';
import { TutorialsPage } from './pages/TutorialsPage';
import { buildIntroTutorMessage } from './services/tutorScriptService';
import { useAlgorithmStore } from './state/useAlgorithmStore';
import { useAvatarStore } from './state/useAvatarStore';
import { useUIStore } from './state/useUIStore';

export function App() {
  useTutorSpeechSync();

  const activeModule = useUIStore((s) => s.activeModule);
  const selectedAlgorithm = useAlgorithmStore((s) => s.selectedAlgorithm);
  const setTutorMessage = useAvatarStore((s) => s.setTutorMessage);
  const setExpression = useAvatarStore((s) => s.setExpression);
  const hydrateSavedVrm = useAvatarStore((s) => s.hydrateSavedVrm);

  useEffect(() => {
    void hydrateSavedVrm();
  }, [hydrateSavedVrm]);

  useEffect(() => {
    if (activeModule === 'puzzles') {
      setTutorMessage({
        id: 'mod-puzzles',
        title: 'Puzzle Lab Active',
        body: 'Explore constraint backtracking in 8-Queens or propositional percept reasoning (Breeze, Stench, Glitter) in Wumpus World.',
        expression: 'thinking',
        animation: 'gesturing',
        timestamp: Date.now(),
      });
      setExpression('thinking');
    } else if (activeModule === 'scenarios') {
      setTutorMessage({
        id: 'mod-scenarios',
        title: 'Practical Scenarios Active',
        body: 'Click any edge on the network to introduce roadblocks or adjust travel costs, and watch weighted algorithms reroute.',
        expression: 'happy',
        animation: 'idle',
        timestamp: Date.now(),
      });
      setExpression('happy');
    } else if (activeModule === 'arena') {
      setTutorMessage({
        id: 'mod-arena',
        title: 'Algorithm Arena Active',
        body: 'Run 2 to 4 algorithms on identical grids and movement rules to compare exploration efficiency and total path cost fairly.',
        expression: 'excited',
        animation: 'idle',
        timestamp: Date.now(),
      });
      setExpression('excited');
    } else if (activeModule === 'playground' || activeModule === 'dashboard') {
      const intro = buildIntroTutorMessage(selectedAlgorithm);
      setTutorMessage(intro);
      setExpression(intro.expression);
    }
  }, [activeModule, selectedAlgorithm, setExpression, setTutorMessage]);

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardPage />;
      case 'playground':
        return <PlaygroundPage />;
      case 'explorer':
        return <ExplorerPage />;
      case 'arena':
        return <ArenaPage />;
      case 'puzzles':
        return <PuzzleLabPage />;
      case 'scenarios':
        return <ScenariosPage />;
      case 'tutorials':
        return <TutorialsPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  return <AppShell>{renderModule()}</AppShell>;
}

export default App;
