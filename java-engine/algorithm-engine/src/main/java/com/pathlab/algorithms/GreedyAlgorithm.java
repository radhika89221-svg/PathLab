
package com.pathlab.algorithms;

import com.pathlab.model.Cell;
import com.pathlab.model.ExecutionEvent;
import com.pathlab.model.Grid;

import java.util.*;

public class GreedyAlgorithm implements PathfindingAlgorithm {

    private int step;

    @Override
    public String getName() {
        return "Greedy Best-First Search";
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

        Map<String, Cell> predecessors = new HashMap<>();
        Set<String> visited = new HashSet<>();

        PriorityQueue<Cell> frontier = new PriorityQueue<>(
                Comparator.comparingDouble(cell ->
                        GridSearchSupport.heuristic(
                                cell, goal, heuristicType
                        )
                )
        );

        frontier.add(start);
        visited.add(GridSearchSupport.key(start));

        addEvent(events, "EXECUTION_STARTED", start,
                "Greedy Best-First Search started");

        while (!frontier.isEmpty()) {

            Cell current = frontier.poll();

            addEvent(events, "NODE_SELECTED", current,
                    "Selected node closest to goal by heuristic");

            addEvent(events, "NODE_VISITED", current,
                    "Node visited");

            if (GridSearchSupport.sameCell(current, goal)) {

                List<Cell> path =
                        GridSearchSupport.reconstructPath(
                                predecessors, start, goal
                        );

                addEvent(events, "PATH_FOUND", goal,
                        "Greedy search found a path");

                addEvent(events, "EXECUTION_COMPLETED", goal,
                        "Greedy search completed");

                return path;
            }

            for (Cell neighbor :
                    GridSearchSupport.getNeighbors(grid, current)) {

                String key = GridSearchSupport.key(neighbor);

                if (!visited.add(key)) {
                    continue;
                }

                predecessors.put(key, current);
                frontier.add(neighbor);

                addEvent(events, "NODE_DISCOVERED", neighbor,
                        "Node added to priority queue");

                addEvent(events, "PREDECESSOR_UPDATED", neighbor,
                        "Predecessor updated");
            }
        }

        addEvent(events, "NO_PATH_FOUND", goal,
                "No path exists");

        addEvent(events, "EXECUTION_COMPLETED", goal,
                "Greedy search completed");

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
