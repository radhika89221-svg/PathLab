
package com.pathlab.algorithms;

import com.pathlab.model.Cell;
import com.pathlab.model.ExecutionEvent;
import com.pathlab.model.Grid;

import java.util.*;

public class IDDFSAlgorithm implements PathfindingAlgorithm {

    private static final int DEFAULT_MAX_DEPTH = 200;
    private static final int MAX_EVENTS = 30000;

    @Override
    public String getName() {
        return "Iterative Deepening Depth First Search";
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

        Cell start = grid.getStart();
        Cell goal = grid.getGoal();

        if (start == null || goal == null
                || grid.isWall(start.getRow(), start.getCol())
                || grid.isWall(goal.getRow(), goal.getCol())) {

            addEvent(events, "NO_PATH_FOUND", goal,
                    "Start or goal is invalid or blocked");

            return new ArrayList<>();
        }

        addEvent(events, "EXECUTION_STARTED", start,
                "IDDFS execution started");

        if (GridSearchSupport.sameCell(start, goal)) {
            addEvent(events, "PATH_FOUND", goal,
                    "Start and goal are the same cell");

            addEvent(events, "EXECUTION_COMPLETED", goal,
                    "IDDFS completed");

            return new ArrayList<>(Collections.singletonList(start));
        }

        int totalCells = grid.getRows() * grid.getCols();

        int requestedDepth = grid.getMaxDepth() > 0
                ? grid.getMaxDepth()
                : DEFAULT_MAX_DEPTH;

        int maxDepth = Math.min(
                requestedDepth,
                Math.max(0, totalCells - 1)
        );

        for (int depth = 0; depth <= maxDepth; depth++) {

            Map<String, Cell> predecessors = new HashMap<>();

            // Stores the shallowest depth at which each cell
            // has been reached during this iteration.
            Map<String, Integer> shallowestDepth = new HashMap<>();

            shallowestDepth.put(
                    GridSearchSupport.key(start),
                    0
            );

            addEvent(events, "DEPTH_ITERATION_STARTED", start,
                    "Starting depth limit: " + depth);

            List<Cell> path = depthLimitedSearch(
                    grid,
                    start,
                    goal,
                    depth,
                    0,
                    predecessors,
                    shallowestDepth,
                    events
            );

            if (!path.isEmpty()) {

                addEvent(events, "PATH_FOUND", goal,
                        "IDDFS found a path at depth " + depth);

                addEvent(events, "EXECUTION_COMPLETED", goal,
                        "IDDFS completed");

                return path;
            }
        }

        addEvent(events, "NO_PATH_FOUND", goal,
                "No path found within the maximum depth of " + maxDepth);

        addEvent(events, "EXECUTION_COMPLETED", goal,
                "IDDFS completed");

        return new ArrayList<>();
    }

    private List<Cell> depthLimitedSearch(
            Grid grid,
            Cell current,
            Cell goal,
            int depthLimit,
            int currentDepth,
            Map<String, Cell> predecessors,
            Map<String, Integer> shallowestDepth,
            List<ExecutionEvent> events) {

        addEvent(events, "NODE_VISITED", current,
                "Node visited at depth " + currentDepth);

        if (GridSearchSupport.sameCell(current, goal)) {
            return GridSearchSupport.reconstructPath(
                    predecessors,
                    grid.getStart(),
                    goal
            );
        }

        if (currentDepth >= depthLimit) {
            return new ArrayList<>();
        }

        String currentKey = GridSearchSupport.key(current);

        for (Cell neighbor :
                GridSearchSupport.getNeighbors(grid, current)) {

            String neighborKey = GridSearchSupport.key(neighbor);

            int nextDepth = currentDepth + 1;

            Integer previousDepth = shallowestDepth.get(neighborKey);

            // A cell already reached at an equal or smaller
            // depth does not need to be explored again.
            if (previousDepth != null && previousDepth <= nextDepth) {
                continue;
            }

            shallowestDepth.put(neighborKey, nextDepth);
            predecessors.put(neighborKey, current);

            addEvent(events, "NODE_DISCOVERED", neighbor,
                    "Node discovered by depth-limited search");

            List<Cell> result = depthLimitedSearch(
                    grid,
                    neighbor,
                    goal,
                    depthLimit,
                    nextDepth,
                    predecessors,
                    shallowestDepth,
                    events
            );

            if (!result.isEmpty()) {
                return result;
            }
        }

        return new ArrayList<>();
    }

    private void addEvent(
            List<ExecutionEvent> events,
            String type,
            Cell cell,
            String message) {

        if (events == null || cell == null) {
            return;
        }

        // Keep memory usage under control while preserving
        // important completion events.
        boolean importantEvent =
                type.equals("PATH_FOUND")
                || type.equals("NO_PATH_FOUND")
                || type.equals("EXECUTION_COMPLETED");

        if (events.size() >= MAX_EVENTS && !importantEvent) {
            return;
        }

        events.add(new ExecutionEvent(
                events.size(),
                type,
                cell.getRow(),
                cell.getCol(),
                message
        ));
    }
}