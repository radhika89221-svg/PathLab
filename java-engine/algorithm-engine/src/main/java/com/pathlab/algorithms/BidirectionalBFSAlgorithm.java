
package com.pathlab.algorithms;

import com.pathlab.model.Cell;
import com.pathlab.model.ExecutionEvent;
import com.pathlab.model.Grid;

import java.util.*;

public class BidirectionalBFSAlgorithm implements PathfindingAlgorithm {

    private int step;

    @Override
    public String getName() {
        return "Bidirectional BFS";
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

        if (GridSearchSupport.sameCell(start, goal)) {
            addEvent(events, "EXECUTION_STARTED", start,
                    "Bidirectional BFS started");
            addEvent(events, "PATH_FOUND", goal,
                    "Start and goal are the same node");
            addEvent(events, "EXECUTION_COMPLETED", goal,
                    "Bidirectional BFS completed");
            return new ArrayList<>(Collections.singletonList(start));
        }

        Queue<Cell> forwardQueue = new LinkedList<>();
        Queue<Cell> backwardQueue = new LinkedList<>();

        Map<String, Cell> forwardParents = new HashMap<>();
        Map<String, Cell> backwardParents = new HashMap<>();

        Set<String> forwardVisited = new HashSet<>();
        Set<String> backwardVisited = new HashSet<>();

        forwardQueue.add(start);
        backwardQueue.add(goal);

        forwardVisited.add(GridSearchSupport.key(start));
        backwardVisited.add(GridSearchSupport.key(goal));

        Cell meetingPoint = null;

        addEvent(events, "EXECUTION_STARTED", start,
                "Bidirectional BFS started");

        while (!forwardQueue.isEmpty() && !backwardQueue.isEmpty()) {

            // Expand the smaller frontier to reduce unnecessary exploration.
            if (forwardQueue.size() <= backwardQueue.size()) {

                meetingPoint = expandFrontier(
                        grid,
                        forwardQueue,
                        forwardParents,
                        forwardVisited,
                        backwardVisited,
                        events,
                        "forward"
                );

            } else {

                meetingPoint = expandFrontier(
                        grid,
                        backwardQueue,
                        backwardParents,
                        backwardVisited,
                        forwardVisited,
                        events,
                        "backward"
                );
            }

            if (meetingPoint != null) {
                break;
            }
        }

        if (meetingPoint == null) {
            addEvent(events, "NO_PATH_FOUND", goal,
                    "No path exists");

            addEvent(events, "EXECUTION_COMPLETED", goal,
                    "Bidirectional BFS completed");

            return new ArrayList<>();
        }

        addEvent(events, "MEETING_POINT_FOUND", meetingPoint,
                "Forward and backward searches met");

        List<Cell> path = new ArrayList<>();

        // Reconstruct start to meeting point.
        Cell current = meetingPoint;

        while (current != null) {
            path.add(current);

            if (GridSearchSupport.sameCell(current, start)) {
                break;
            }

            current = forwardParents.get(
                    GridSearchSupport.key(current)
            );
        }

        if (path.isEmpty()
                || !GridSearchSupport.sameCell(
                        path.get(path.size() - 1), start)) {
            return new ArrayList<>();
        }

        Collections.reverse(path);

        // Continue from meeting point to goal.
        current = backwardParents.get(
                GridSearchSupport.key(meetingPoint)
        );

        while (current != null) {
            path.add(current);

            if (GridSearchSupport.sameCell(current, goal)) {
                break;
            }

            current = backwardParents.get(
                    GridSearchSupport.key(current)
            );
        }

        addEvent(events, "PATH_FOUND", goal,
                "Bidirectional BFS found a path");

        addEvent(events, "EXECUTION_COMPLETED", goal,
                "Bidirectional BFS completed");

        return path;
    }

    private Cell expandFrontier(
            Grid grid,
            Queue<Cell> queue,
            Map<String, Cell> parents,
            Set<String> visited,
            Set<String> oppositeVisited,
            List<ExecutionEvent> events,
            String side) {

        int levelSize = queue.size();

        for (int i = 0; i < levelSize; i++) {

            Cell current = queue.poll();

            addEvent(events, "NODE_SELECTED", current,
                    "Selected node from " + side + " frontier");

            addEvent(events, "NODE_VISITED", current,
                    "Node visited from " + side + " search");

            if (oppositeVisited.contains(
                    GridSearchSupport.key(current))) {
                return current;
            }

            for (Cell neighbor :
                    GridSearchSupport.getNeighbors(grid, current)) {

                String key = GridSearchSupport.key(neighbor);

                if (!visited.add(key)) {
                    continue;
                }

                parents.put(key, current);
                queue.add(neighbor);

                addEvent(events, "NODE_DISCOVERED", neighbor,
                        "Node discovered by " + side + " search");

                if (oppositeVisited.contains(key)) {
                    return neighbor;
                }
            }
        }

        return null;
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
