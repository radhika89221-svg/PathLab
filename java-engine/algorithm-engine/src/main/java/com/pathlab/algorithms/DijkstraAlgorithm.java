
package com.pathlab.algorithms;

import com.pathlab.model.Cell;
import com.pathlab.model.ExecutionEvent;
import com.pathlab.model.Grid;

import java.util.*;

public class DijkstraAlgorithm implements PathfindingAlgorithm {

    private int step;

    @Override
    public String getName() {
        return "Dijkstra's Algorithm";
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

    private List<Cell> search(Grid grid, List<ExecutionEvent> events) {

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

        Map<String, Double> distances = new HashMap<>();
        Map<String, Cell> predecessors = new HashMap<>();
        Set<String> visited = new HashSet<>();

        PriorityQueue<Cell> queue = new PriorityQueue<>(
                Comparator.comparingDouble(cell ->
                        distances.getOrDefault(
                                GridSearchSupport.key(cell),
                                Double.POSITIVE_INFINITY
                        )
                )
        );

        distances.put(GridSearchSupport.key(start), 0.0);
        queue.add(start);

        addEvent(events, "EXECUTION_STARTED", start,
                "Dijkstra execution started");

        while (!queue.isEmpty()) {

            Cell current = queue.poll();
            String currentKey = GridSearchSupport.key(current);

            if (!visited.add(currentKey)) {
                continue;
            }

            addEvent(events, "NODE_SELECTED", current,
                    "Selected node with minimum distance");

            addEvent(events, "NODE_VISITED", current,
                    "Node visited");

            if (GridSearchSupport.sameCell(current, goal)) {

                List<Cell> path =
                        GridSearchSupport.reconstructPath(
                                predecessors, start, goal
                        );

                addEvent(events, "PATH_FOUND", goal,
                        "Shortest path found");

                addEvent(events, "EXECUTION_COMPLETED", goal,
                        "Dijkstra completed");

                return path;
            }

            for (Cell neighbor :
                    GridSearchSupport.getNeighbors(grid, current)) {

                String neighborKey = GridSearchSupport.key(neighbor);

                if (visited.contains(neighborKey)) {
                    continue;
                }

                double movementCost =
                        GridSearchSupport.movementCost(
                                grid, current, neighbor
                        );

                if (movementCost < 0) {
                    throw new IllegalArgumentException(
                            "Dijkstra cannot process negative movement costs"
                    );
                }

                double newDistance =
                        distances.get(currentKey) + movementCost;

                if (newDistance < distances.getOrDefault(
                        neighborKey, Double.POSITIVE_INFINITY)) {

                    distances.put(neighborKey, newDistance);
                    predecessors.put(neighborKey, current);
                    queue.add(neighbor);

                    addEvent(events, "NODE_DISCOVERED", neighbor,
                            "Node discovered");

                    addEvent(events, "DISTANCE_UPDATED", neighbor,
                            "Distance updated to " + newDistance);

                    addEvent(events, "PREDECESSOR_UPDATED", neighbor,
                            "Predecessor updated");
                }
            }
        }

        addEvent(events, "NO_PATH_FOUND", goal,
                "No path exists");

        addEvent(events, "EXECUTION_COMPLETED", goal,
                "Dijkstra completed");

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