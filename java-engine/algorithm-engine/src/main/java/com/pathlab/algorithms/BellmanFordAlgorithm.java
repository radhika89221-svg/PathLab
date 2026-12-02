
package com.pathlab.algorithms;

import com.pathlab.model.Cell;
import com.pathlab.model.ExecutionEvent;
import com.pathlab.model.Grid;

import java.util.*;

public class BellmanFordAlgorithm implements PathfindingAlgorithm {

    private int step;

    private static class Edge {
        Cell from;
        Cell to;
        double weight;

        Edge(Cell from, Cell to, double weight) {
            this.from = from;
            this.to = to;
            this.weight = weight;
        }
    }

    @Override
    public String getName() {
        return "Bellman-Ford Algorithm";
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

        if (grid.isUseWeights() && !grid.isAllowNegativeWeights()) {
            // Reject negative cell weights when negative weights are disabled.
            for (int row = 0; row < grid.getRows(); row++) {
                for (int col = 0; col < grid.getCols(); col++) {
                    if (!grid.isWall(row, col)
                            && grid.getWeight(row, col) < 0) {
                        throw new IllegalArgumentException(
                                "Negative weights are disabled for this simulation"
                        );
                    }
                }
            }
        }

        List<Cell> nodes = new ArrayList<>();

        for (int row = 0; row < grid.getRows(); row++) {
            for (int col = 0; col < grid.getCols(); col++) {
                if (!grid.isWall(row, col)) {
                    nodes.add(new Cell(row, col));
                }
            }
        }

        List<Edge> edges = new ArrayList<>();

        for (Cell node : nodes) {
            for (Cell neighbor :
                    GridSearchSupport.getNeighbors(grid, node)) {

                double weight = GridSearchSupport.movementCost(
                        grid, node, neighbor
                );

                edges.add(new Edge(node, neighbor, weight));
            }
        }

        Map<String, Double> distances = new HashMap<>();
        Map<String, Cell> predecessors = new HashMap<>();

        for (Cell node : nodes) {
            distances.put(
                    GridSearchSupport.key(node),
                    Double.POSITIVE_INFINITY
            );
        }

        distances.put(GridSearchSupport.key(start), 0.0);

        addEvent(events, "EXECUTION_STARTED", start,
                "Bellman-Ford execution started");

        for (int i = 0; i < nodes.size() - 1; i++) {

            boolean updated = false;

            addEvent(events, "RELAXATION_PASS_STARTED", start,
                    "Starting relaxation pass " + (i + 1));

            for (Edge edge : edges) {

                String fromKey = GridSearchSupport.key(edge.from);
                String toKey = GridSearchSupport.key(edge.to);

                double fromDistance = distances.get(fromKey);

                if (fromDistance == Double.POSITIVE_INFINITY) {
                    continue;
                }

                double newDistance = fromDistance + edge.weight;

                if (newDistance < distances.get(toKey)) {

                    distances.put(toKey, newDistance);
                    predecessors.put(toKey, edge.from);
                    updated = true;

                    addEvent(events, "DISTANCE_UPDATED", edge.to,
                            "Distance updated to " + newDistance);

                    addEvent(events, "PREDECESSOR_UPDATED", edge.to,
                            "Predecessor updated");
                }
            }

            if (!updated) {
                break;
            }
        }

        // Detect a reachable negative-weight cycle.
        for (Edge edge : edges) {

            String fromKey = GridSearchSupport.key(edge.from);
            String toKey = GridSearchSupport.key(edge.to);

            double fromDistance = distances.get(fromKey);

            if (fromDistance != Double.POSITIVE_INFINITY
                    && fromDistance + edge.weight < distances.get(toKey)) {

                addEvent(events, "NEGATIVE_CYCLE_DETECTED", edge.to,
                        "Reachable negative-weight cycle detected");

                addEvent(events, "EXECUTION_COMPLETED", edge.to,
                        "Bellman-Ford stopped because of a negative cycle");

                return new ArrayList<>();
            }
        }

        if (distances.get(GridSearchSupport.key(goal))
                == Double.POSITIVE_INFINITY) {

            addEvent(events, "NO_PATH_FOUND", goal,
                    "No path exists");

            addEvent(events, "EXECUTION_COMPLETED", goal,
                    "Bellman-Ford completed");

            return new ArrayList<>();
        }

        List<Cell> path = GridSearchSupport.reconstructPath(
                predecessors, start, goal
        );

        addEvent(events, "PATH_FOUND", goal,
                "Bellman-Ford path found");

        addEvent(events, "EXECUTION_COMPLETED", goal,
                "Bellman-Ford completed");

        return path;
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
