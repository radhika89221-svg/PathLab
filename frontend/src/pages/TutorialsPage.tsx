import { ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { buildIntroTutorMessage } from '../services/tutorScriptService';
import { useAlgorithmStore } from '../state/useAlgorithmStore';
import { useAvatarStore } from '../state/useAvatarStore';
import { useExecutionStore } from '../state/useExecutionStore';
import { useGridStore } from '../state/useGridStore';
import { useUIStore } from '../state/useUIStore';
import type { AlgorithmId } from '../types/algorithm';

interface LessonCard {
  id: string;
  chapter: string;
  title: string;
  summary: string;
  takeaways: string[];
  algorithmId: AlgorithmId;
  preset: 'weighted-detour' | 'u-trap' | 'open-field';
}

const LESSONS: LessonCard[] = [
  {
    id: 'bfs-vs-dfs',
    chapter: '01 · Uninformed Traversal',
    title: 'Queue Waves (BFS) vs. Deep Probes (DFS)',
    summary:
      'See why Breadth-First Search expands in concentric rings to guarantee minimum hops, while Depth-First Search dives down a single corridor and backtracks at dead ends.',
    takeaways: [
      'FIFO Queue expands neighbors level by level.',
      'LIFO Stack plunges deep and backtracks at dead ends.',
      'Run both on a generated maze in the Arena.',
    ],
    algorithmId: 'dfs',
    preset: 'open-field',
  },
  {
    id: 'weighted-dijkstra',
    chapter: '02 · Weighted Graphs',
    title: 'Why BFS Fails on Weighted Terrain (Dijkstra)',
    summary:
      'When terrain increases cell costs to 5x or 10x, counting hops is no longer optimal. Dijkstra relaxes edge costs using a min-priority queue.',
    takeaways: [
      'Accumulated distance g(n) tracks cheapest cost from Start.',
      'Edge relaxation updates neighbors whenever a cheaper path is found.',
      'Watch Dijkstra route cleanly around the 10x weighted barrier.',
    ],
    algorithmId: 'dijkstra',
    preset: 'weighted-detour',
  },
  {
    id: 'astar-vs-greedy',
    chapter: '03 · Heuristic Search',
    title: 'Admissible Guidance: A* Search vs. Greedy Best-First',
    summary:
      'Greedy Best-First chases h(n) blindly and gets tricked by U-shaped walls into long detours. A* balances f(n) = g(n) + h(n) to stay both fast and optimal.',
    takeaways: [
      'Greedy ignores g(n) (cost spent so far).',
      'A* remains optimal whenever h(n) never overestimates true cost.',
      'Test both on the U-Shaped Trap preset.',
    ],
    algorithmId: 'astar',
    preset: 'u-trap',
  },
  {
    id: 'bidirectional-bellman',
    chapter: '04 · Specialized Strategies',
    title: 'Meet in the Middle (Bi-BFS) & Edge Passes (Bellman-Ford)',
    summary:
      'Bidirectional BFS shrinks the search area by expanding from both ends until frontiers meet. Bellman-Ford relaxes all edges repeatedly so negative weights are supported.',
    takeaways: [
      'Bi-BFS cuts search radius roughly in half on open graphs.',
      'Bellman-Ford handles negative edges where Dijkstra fails.',
    ],
    algorithmId: 'bidirectional-bfs',
    preset: 'open-field',
  },
];

export function TutorialsPage() {
  const selectAlgorithm = useAlgorithmStore((s) => s.selectAlgorithm);
  const loadPresetLayout = useGridStore((s) => s.loadPresetLayout);
  const resetExecution = useExecutionStore((s) => s.resetExecution);
  const setActiveModule = useUIStore((s) => s.setActiveModule);
  const setTutorMessage = useAvatarStore((s) => s.setTutorMessage);
  const setExpression = useAvatarStore((s) => s.setExpression);

  const launchLesson = (lesson: LessonCard) => {
    resetExecution();
    loadPresetLayout(lesson.preset);
    selectAlgorithm(lesson.algorithmId);
    const intro = buildIntroTutorMessage(lesson.algorithmId);
    setTutorMessage(intro);
    setExpression(intro.expression);
    setActiveModule('playground');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <p className="text-xs text-[#A3A6BC]">
        Launch a guided lesson to load its grid preset and pair the Virtual Instructor with the
        algorithm under study.
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        {LESSONS.map((lesson) => (
          <Card key={lesson.id} className="flex flex-col justify-between p-5 space-y-4">
            <div className="space-y-2">
              <div className="text-[11px] font-medium text-[#9B7CFF]">{lesson.chapter}</div>
              <h3 className="text-base font-semibold text-[#F3F2FA]">{lesson.title}</h3>
              <p className="text-xs leading-relaxed text-[#A3A6BC]">{lesson.summary}</p>
              <ul className="pt-1.5 space-y-1 text-xs text-[#F3F2FA]/90 list-disc list-inside">
                {lesson.takeaways.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#303348] pt-3">
              <Button
                variant="primary"
                size="sm"
                onClick={() => launchLesson(lesson)}
                icon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                Open Preset in Playground
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
