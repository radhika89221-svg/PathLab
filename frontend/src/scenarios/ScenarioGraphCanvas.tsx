import type { PracticalScenario, ScenarioEdge } from '../types/scenario';
import type { ScenarioRouteResult } from './scenarioEngine';

interface ScenarioGraphCanvasProps {
  scenario: PracticalScenario;
  edges: ScenarioEdge[];
  startId: string;
  endId: string;
  selectedEdgeId: string | null;
  route: ScenarioRouteResult;
  onSelectEdge: (edgeId: string) => void;
  onSelectNode: (nodeId: string) => void;
}

export function ScenarioGraphCanvas({
  scenario,
  edges,
  startId,
  endId,
  selectedEdgeId,
  route,
  onSelectEdge,
  onSelectNode,
}: ScenarioGraphCanvasProps) {
  const nodeMap = new Map(scenario.nodes.map((n) => [n.id, n]));
  const pathEdgeSet = new Set(route.pathEdgeIds);
  const pathNodeSet = new Set(route.pathNodeIds);
  const exploredNodeSet = new Set(route.exploredNodeIds);

  return (
    <div className="w-full overflow-hidden rounded-xl border border-[#303348] bg-[#10111B]">
      <svg
        viewBox="0 0 800 460"
        className="h-auto w-full select-none"
        role="img"
        aria-label={`${scenario.title} interactive graph`}
      >
        {/* Subtle coordinate grid backdrop */}
        <defs>
          <pattern id="scenario-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="#1E2235"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="800" height="460" fill="url(#scenario-grid)" />

        {/* Edges */}
        {edges.map((edge) => {
          const from = nodeMap.get(edge.from);
          const to = nodeMap.get(edge.to);
          if (!from || !to) return null;

          const isPath = pathEdgeSet.has(edge.id);
          const isSelected = selectedEdgeId === edge.id;
          const mx = (from.x + to.x) / 2;
          const my = (from.y + to.y) / 2;

          return (
            <g
              key={edge.id}
              onClick={() => onSelectEdge(edge.id)}
              className="cursor-pointer"
            >
              {/* Wide invisible hit area for easy edge clicking */}
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="transparent"
                strokeWidth="18"
              />
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={
                  edge.blocked
                    ? '#F43F5E'
                    : isPath
                      ? '#5CE1D1'
                      : isSelected
                        ? '#9B7CFF'
                        : '#3E4361'
                }
                strokeWidth={isPath ? 4.5 : isSelected ? 3.5 : 2.25}
                strokeDasharray={edge.blocked ? '6 5' : undefined}
                strokeOpacity={edge.blocked ? 0.65 : 1}
              />

              {/* Edge Cost Pill */}
              <g transform={`translate(${mx}, ${my})`}>
                <rect
                  x="-18"
                  y="-11"
                  width="36"
                  height="22"
                  rx="5"
                  fill={edge.blocked ? '#381622' : isSelected ? '#2B2347' : '#171927'}
                  stroke={edge.blocked ? '#F43F5E' : isPath ? '#5CE1D1' : '#303348'}
                  strokeWidth="1"
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={edge.blocked ? '#FDA4AF' : isPath ? '#5CE1D1' : '#F3F2FA'}
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {edge.blocked ? 'BLK' : edge.weight}
                </text>
              </g>
            </g>
          );
        })}

        {/* Nodes */}
        {scenario.nodes.map((node) => {
          const isStart = node.id === startId;
          const isEnd = node.id === endId;
          const isOnPath = pathNodeSet.has(node.id);
          const isExplored = exploredNodeSet.has(node.id);

          const fill = isStart
            ? '#5CE1D1'
            : isEnd
              ? '#9B7CFF'
              : isOnPath
                ? '#1F3B3E'
                : isExplored
                  ? '#262344'
                  : '#1B1D2C';

          const stroke = isStart
            ? '#8BF2E5'
            : isEnd
              ? '#C4B0FF'
              : isOnPath
                ? '#5CE1D1'
                : isExplored
                  ? '#9B7CFF'
                  : '#474C6B';

          return (
            <g
              key={node.id}
              transform={`translate(${node.x}, ${node.y})`}
              onClick={() => onSelectNode(node.id)}
              className="cursor-pointer"
            >
              <circle r="18" fill={fill} stroke={stroke} strokeWidth="2.5" />
              <text
                y="32"
                textAnchor="middle"
                fill="#F3F2FA"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {node.label}
              </text>
              {(isStart || isEnd) && (
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#10111B"
                  fontSize="11"
                  fontWeight="700"
                >
                  {isStart ? 'S' : 'G'}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
