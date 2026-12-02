import type { AlgorithmId } from '../types/algorithm';
import type { PracticalScenario, ScenarioEdge } from '../types/scenario';
import { ALGORITHM_CATALOG } from '../algorithms/catalog';

export const PRACTICAL_SCENARIOS: PracticalScenario[] = [
  {
    id: 'campus-navigation',
    title: 'University Campus Navigation',
    subtitle: 'Pedestrian walkways, library shortcuts, and construction detours',
    description:
      'Navigate between academic buildings across weighted walkways representing walking time in minutes. Toggle construction roadblocks on any walkway to observe how algorithms reroute.',
    unitLabel: 'min walk',
    recommendedAlgorithms: ['dijkstra', 'astar', 'bfs'],
    defaultStartId: 'gate',
    defaultEndId: 'lab',
    nodes: [
      { id: 'gate', label: 'Main Gate', x: 90, y: 240, kind: 'hub' },
      { id: 'quad', label: 'Central Quad', x: 255, y: 235, kind: 'intersection' },
      { id: 'library', label: 'Science Library', x: 265, y: 105, kind: 'landmark' },
      { id: 'commons', label: 'Student Union', x: 270, y: 375, kind: 'landmark' },
      { id: 'hall', label: 'Lecture Hall B', x: 470, y: 125, kind: 'landmark' },
      { id: 'bridge', label: 'Skybridge', x: 475, y: 255, kind: 'intersection' },
      { id: 'gym', label: 'Athletics Center', x: 485, y: 385, kind: 'landmark' },
      { id: 'lab', label: 'Robotics Lab', x: 695, y: 225, kind: 'terminal' },
    ],
    edges: [
      { id: 'e1', from: 'gate', to: 'quad', weight: 3, blocked: false },
      { id: 'e2', from: 'gate', to: 'library', weight: 5, blocked: false },
      { id: 'e3', from: 'gate', to: 'commons', weight: 4, blocked: false },
      { id: 'e4', from: 'quad', to: 'library', weight: 2, blocked: false },
      { id: 'e5', from: 'quad', to: 'commons', weight: 3, blocked: false },
      { id: 'e6', from: 'quad', to: 'bridge', weight: 4, blocked: false },
      { id: 'e7', from: 'library', to: 'hall', weight: 4, blocked: false },
      { id: 'e8', from: 'hall', to: 'bridge', weight: 2, blocked: false },
      { id: 'e9', from: 'hall', to: 'lab', weight: 5, blocked: false },
      { id: 'e10', from: 'bridge', to: 'lab', weight: 3, blocked: false },
      { id: 'e11', from: 'commons', to: 'gym', weight: 4, blocked: false },
      { id: 'e12', from: 'gym', to: 'bridge', weight: 3, blocked: false },
      { id: 'e13', from: 'gym', to: 'lab', weight: 6, blocked: false },
    ],
  },
  {
    id: 'cab-routing',
    title: 'City Cab Dispatch Routing',
    subtitle: 'Illustrative urban intersections with surge & traffic congestion weights',
    description:
      'Dispatch a cab across an illustrative city grid where edge weights reflect estimated travel minutes. Introduce street closures or adjust congestion costs to compare hop-minimal BFS vs cost-optimal Dijkstra/A*.',
    unitLabel: 'min drive',
    recommendedAlgorithms: ['astar', 'dijkstra', 'greedy'],
    defaultStartId: 'station',
    defaultEndId: 'hospital',
    nodes: [
      { id: 'station', label: 'Central Station', x: 95, y: 355, kind: 'hub' },
      { id: 'market', label: 'Old Market', x: 115, y: 145, kind: 'landmark' },
      { id: 'avenue', label: '5th Ave Hub', x: 315, y: 245, kind: 'intersection' },
      { id: 'tunnel', label: 'River Tunnel', x: 325, y: 95, kind: 'intersection' },
      { id: 'plaza', label: 'Civic Plaza', x: 335, y: 390, kind: 'landmark' },
      { id: 'overpass', label: 'East Overpass', x: 540, y: 155, kind: 'intersection' },
      { id: 'midtown', label: 'Midtown Circle', x: 535, y: 325, kind: 'intersection' },
      { id: 'hospital', label: 'Metro Hospital', x: 705, y: 225, kind: 'terminal' },
    ],
    edges: [
      { id: 'c1', from: 'station', to: 'market', weight: 6, blocked: false },
      { id: 'c2', from: 'station', to: 'avenue', weight: 5, blocked: false },
      { id: 'c3', from: 'station', to: 'plaza', weight: 3, blocked: false },
      { id: 'c4', from: 'market', to: 'tunnel', weight: 4, blocked: false },
      { id: 'c5', from: 'market', to: 'avenue', weight: 4, blocked: false },
      { id: 'c6', from: 'tunnel', to: 'overpass', weight: 5, blocked: false },
      { id: 'c7', from: 'avenue', to: 'overpass', weight: 7, blocked: false },
      { id: 'c8', from: 'avenue', to: 'midtown', weight: 4, blocked: false },
      { id: 'c9', from: 'plaza', to: 'midtown', weight: 5, blocked: false },
      { id: 'c10', from: 'overpass', to: 'hospital', weight: 4, blocked: false },
      { id: 'c11', from: 'midtown', to: 'hospital', weight: 4, blocked: false },
      { id: 'c12', from: 'overpass', to: 'midtown', weight: 3, blocked: false },
    ],
  },
  {
    id: 'airport-network',
    title: 'Regional Airline Route Planner',
    subtitle: 'Illustrative hub-and-spoke flight legs weighted by flight duration',
    description:
      'Plan multi-leg flights across regional hubs. Close a weather-affected corridor or edit flight durations to see why hop-count BFS differs from minimum-duration Dijkstra.',
    unitLabel: 'hrs flight',
    recommendedAlgorithms: ['dijkstra', 'bfs', 'bellman-ford'],
    defaultStartId: 'west',
    defaultEndId: 'coast',
    nodes: [
      { id: 'west', label: 'SFO Hub', x: 90, y: 230, kind: 'hub' },
      { id: 'mountain', label: 'DEN Hub', x: 280, y: 125, kind: 'intersection' },
      { id: 'desert', label: 'PHX Hub', x: 270, y: 350, kind: 'landmark' },
      { id: 'central', label: 'ORD Hub', x: 475, y: 120, kind: 'hub' },
      { id: 'south', label: 'DFW Hub', x: 465, y: 340, kind: 'hub' },
      { id: 'east', label: 'ATL Hub', x: 590, y: 245, kind: 'intersection' },
      { id: 'coast', label: 'BOS Terminal', x: 710, y: 155, kind: 'terminal' },
    ],
    edges: [
      { id: 'a1', from: 'west', to: 'mountain', weight: 2.5, blocked: false },
      { id: 'a2', from: 'west', to: 'desert', weight: 1.8, blocked: false },
      { id: 'a3', from: 'mountain', to: 'central', weight: 2.2, blocked: false },
      { id: 'a4', from: 'mountain', to: 'south', weight: 2.1, blocked: false },
      { id: 'a5', from: 'desert', to: 'south', weight: 2.4, blocked: false },
      { id: 'a6', from: 'central', to: 'coast', weight: 2.3, blocked: false },
      { id: 'a7', from: 'central', to: 'east', weight: 1.9, blocked: false },
      { id: 'a8', from: 'south', to: 'east', weight: 2.0, blocked: false },
      { id: 'a9', from: 'east', to: 'coast', weight: 2.4, blocked: false },
      { id: 'a10', from: 'west', to: 'central', weight: 4.3, blocked: false },
    ],
  },
];

export interface ScenarioRouteResult {
  algorithmId: AlgorithmId;
  pathNodeIds: string[];
  pathEdgeIds: string[];
  exploredNodeIds: string[];
  totalCost: number;
  hops: number;
  reachable: boolean;
  note: string;
}

export function solveScenarioGraph(
  scenario: PracticalScenario,
  edges: ScenarioEdge[],
  startId: string,
  endId: string,
  algorithmId: AlgorithmId,
): ScenarioRouteResult {
  const nodeMap = new Map(scenario.nodes.map((n) => [n.id, n]));
  const adj = new Map<string, Array<{ to: string; edgeId: string; weight: number }>>();
  for (const n of scenario.nodes) adj.set(n.id, []);

  for (const e of edges) {
    if (e.blocked) continue;
    adj.get(e.from)?.push({ to: e.to, edgeId: e.id, weight: e.weight });
    adj.get(e.to)?.push({ to: e.from, edgeId: e.id, weight: e.weight });
  }

  const startNode = nodeMap.get(startId);
  const endNode = nodeMap.get(endId);
  if (!startNode || !endNode) {
    return {
      algorithmId,
      pathNodeIds: [],
      pathEdgeIds: [],
      exploredNodeIds: [],
      totalCost: 0,
      hops: 0,
      reachable: false,
      note: 'Select valid start and destination nodes.',
    };
  }

  const pixelScale = 0.025; // Illustrative Euclidean heuristic scaled to edge weight units
  const h = (id: string) => {
    const a = nodeMap.get(id)!;
    return Math.hypot(a.x - endNode.x, a.y - endNode.y) * pixelScale;
  };

  const algoMeta = ALGORITHM_CATALOG[algorithmId];
  const useWeights = algoMeta.constraints.supportsWeights;
  const exploredOrder: string[] = [];
  const parentNode = new Map<string, string>();
  const parentEdge = new Map<string, string>();
  let found = false;

  if (algorithmId === 'bfs' || algorithmId === 'bidirectional-bfs' || algorithmId === 'iddfs') {
    const visited = new Set<string>([startId]);
    const queue = [startId];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      exploredOrder.push(curr);
      if (curr === endId) {
        found = true;
        break;
      }
      for (const nb of adj.get(curr) ?? []) {
        if (!visited.has(nb.to)) {
          visited.add(nb.to);
          parentNode.set(nb.to, curr);
          parentEdge.set(nb.to, nb.edgeId);
          queue.push(nb.to);
        }
      }
    }
  } else if (algorithmId === 'dfs') {
    const visited = new Set<string>();
    const stack = [startId];
    while (stack.length > 0) {
      const curr = stack.pop()!;
      if (visited.has(curr)) continue;
      visited.add(curr);
      exploredOrder.push(curr);
      if (curr === endId) {
        found = true;
        break;
      }
      const neighbors = [...(adj.get(curr) ?? [])].reverse();
      for (const nb of neighbors) {
        if (!visited.has(nb.to)) {
          if (!parentNode.has(nb.to)) {
            parentNode.set(nb.to, curr);
            parentEdge.set(nb.to, nb.edgeId);
          }
          stack.push(nb.to);
        }
      }
    }
  } else {
    // Dijkstra, A*, Greedy, Bellman-Ford
    const dist = new Map<string, number>([[startId, 0]]);
    const settled = new Set<string>();
    const pq: Array<{ id: string; priority: number; g: number }> = [
      { id: startId, priority: algorithmId === 'greedy' ? h(startId) : 0, g: 0 },
    ];

    while (pq.length > 0) {
      pq.sort((a, b) => a.priority - b.priority);
      const curr = pq.shift()!;
      if (settled.has(curr.id)) continue;
      settled.add(curr.id);
      exploredOrder.push(curr.id);

      if (curr.id === endId) {
        found = true;
        break;
      }

      for (const nb of adj.get(curr.id) ?? []) {
        if (settled.has(nb.to)) continue;
        const w = useWeights ? nb.weight : 1;
        const nextG = curr.g + w;
        const bestG = dist.get(nb.to) ?? Infinity;
        if (algorithmId === 'greedy') {
          if (!dist.has(nb.to)) {
            dist.set(nb.to, nextG);
            parentNode.set(nb.to, curr.id);
            parentEdge.set(nb.to, nb.edgeId);
            pq.push({ id: nb.to, priority: h(nb.to), g: nextG });
          }
        } else if (nextG < bestG) {
          dist.set(nb.to, nextG);
          parentNode.set(nb.to, curr.id);
          parentEdge.set(nb.to, nb.edgeId);
          const priority = algorithmId === 'astar' ? nextG + h(nb.to) : nextG;
          pq.push({ id: nb.to, priority, g: nextG });
        }
      }
    }
  }

  if (!found && startId !== endId) {
    return {
      algorithmId,
      pathNodeIds: [],
      pathEdgeIds: [],
      exploredNodeIds: exploredOrder,
      totalCost: 0,
      hops: 0,
      reachable: false,
      note: 'All routes between the selected hubs are currently blocked.',
    };
  }

  const pathNodeIds: string[] = [];
  const pathEdgeIds: string[] = [];
  let cursor: string | undefined = endId;
  const guard = new Set<string>();
  let totalCost = 0;

  while (cursor && !guard.has(cursor)) {
    guard.add(cursor);
    pathNodeIds.push(cursor);
    if (cursor === startId) break;
    const eid = parentEdge.get(cursor);
    if (eid) {
      pathEdgeIds.push(eid);
      const edgeObj = edges.find((e) => e.id === eid);
      if (edgeObj) totalCost += edgeObj.weight;
    }
    cursor = parentNode.get(cursor);
  }

  pathNodeIds.reverse();
  pathEdgeIds.reverse();

  return {
    algorithmId,
    pathNodeIds,
    pathEdgeIds,
    exploredNodeIds: exploredOrder,
    totalCost: Number(totalCost.toFixed(2)),
    hops: Math.max(0, pathNodeIds.length - 1),
    reachable: true,
    note: useWeights
      ? `${algoMeta.shortName} optimized edge weights across ${pathNodeIds.length - 1} segments.`
      : `${algoMeta.shortName} ignores edge weights and counts hops (${pathNodeIds.length - 1} segments).`,
  };
}
