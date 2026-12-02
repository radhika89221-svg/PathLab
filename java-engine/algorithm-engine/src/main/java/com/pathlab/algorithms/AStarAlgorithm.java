
package com.pathlab.algorithms;

import com.pathlab.model.Cell;
import com.pathlab.model.ExecutionEvent;
import com.pathlab.model.Grid;

import java.util.*;

public class AStarAlgorithm implements PathfindingAlgorithm {

    private int step;

    @Override
    public String getName() {
        return "A* Search";
    }

    @Override
    public List<Cell> execute(Grid grid) {
        return search(grid, null);
    }

    @Override
    public List<ExecutionEvent> executeWithEvents(Grid grid) {
        List<ExecutionEvent> events = new ArrayList<>();
        search(grid, events);
        return events;
    }

    private List<Cell> search(
            Grid grid,
            List<ExecutionEvent> events) {

        step = 0;

        Cell start = grid.getStart();
        Cell goal = grid.getGoal();

        if (start == null || goal == null
                || grid.isWall(start.getRow(), start.getCol())
                || grid.isWall(goal.getRow(), goal.getCol())) {
            addEvent(events, "NO_PATH_FOUND", goal,
                    "Start or goal is invalid or blocked");
            return new ArrayList<>();
        }

        String heuristicType = grid.getHeuristic();

        Map<String, Double> gScore = new HashMap<>();
        Map<String, Double> fScore = new HashMap<>();
        Map<String, Cell> predecessors = new HashMap<>();
        Set<String> closed = new HashSet<>();

        String startKey = GridSearchSupport.key(start);

        gScore.put(startKey, 0.0);

        fScore.put(
                startKey,
                GridSearchSupport.heuristic(start, goal, heuristicType)
        );

        PriorityQueue<Cell> open = new PriorityQueue<>(
                Comparator.comparingDouble(cell ->
                        fScore.getOrDefault(
                                GridSearchSupport.key(cell),
                                Double.POSITIVE_INFINITY
                        )
                )
        );

        open.add(start);

        addEvent(events, "EXECUTION_STARTED", start,
                "A* execution started");

        while (!open.isEmpty()) {

            Cell current = open.poll();
            String currentKey = GridSearchSupport.key(current);

            if (closed.contains(currentKey)) {
                continue;
            }

            addEvent(events, "NODE_SELECTED", current,
                    "Selected node with lowest estimated total cost");

            addEvent(events, "NODE_VISITED", current,
                    "Node visited");

            if (GridSearchSupport.sameCell(current, goal)) {

                List<Cell> path =
                        GridSearchSupport.reconstructPath(
                                predecessors, start, goal
                        );

                addEvent(events, "PATH_FOUND", goal,
                        "A* path found");

                addEvent(events, "EXECUTION_COMPLETED", goal,
                        "A* completed");

                return path;
            }

            closed.add(currentKey);

            for (Cell neighbor :
                    GridSearchSupport.getNeighbors(grid, current)) {

                String neighborKey = GridSearchSupport.key(neighbor);

                if (closed.contains(neighborKey)) {
                    continue;
                }

                double movementCost =
                        GridSearchSupport.movementCost(
                                grid, current, neighbor
                        );

                if (movementCost < 0) {
                    throw new IllegalArgumentException(
                            "A* cannot process negative movement costs"
                    );
                }

                double tentativeG =
                        gScore.get(currentKey) + movementCost;

                if (tentativeG < gScore.getOrDefault(
                        neighborKey, Double.POSITIVE_INFINITY)) {

                    predecessors.put(neighborKey, current);
                    gScore.put(neighborKey, tentativeG);

                    double estimate =
                            tentativeG
                            + GridSearchSupport.heuristic(
                                    neighbor, goal, heuristicType
                            );

                    fScore.put(neighborKey, estimate);

                    // Add the improved node again so its priority is refreshed.
                    open.add(neighbor);

                    addEvent(events, "NODE_DISCOVERED", neighbor,
                            "Node discovered");

                    addEvent(events, "DISTANCE_UPDATED", neighbor,
                            "Movement cost updated to " + tentativeG);

                    addEvent(events, "PREDECESSOR_UPDATED", neighbor,
                            "Predecessor updated");
                }
            }
        }

        addEvent(events, "NO_PATH_FOUND", goal,
                "No path exists");

        addEvent(events, "EXECUTION_COMPLETED", goal,
                "A* completed");

        return new ArrayList<>();
    }

    private void addEvent(
            List<ExecutionEvent> events,
            String type,
            Cell cell,
            String message) {

        if (events != null && cell != null) {
            events.add(new ExecutionEvent(
                    step++,
                    type,
                    cell.getRow(),
                    cell.getCol(),
                    message
            ));
        }
    }
}
