
package com.pathlab.algorithms;

import com.pathlab.model.Cell;
import com.pathlab.model.ExecutionEvent;
import com.pathlab.model.Grid;

import java.util.*;

public class DFSAlgorithm implements PathfindingAlgorithm {

    @Override
    public String getName() {
        return "Depth First Search";
    }

    @Override
    public List<Cell> execute(Grid grid) {
        return runDFS(grid, null);
    }

    @Override
    public List<ExecutionEvent> executeWithEvents(Grid grid) {
        List<ExecutionEvent> events = new ArrayList<>();
        runDFS(grid, events);
        return events;
    }

    private List<Cell> runDFS(
            Grid grid,
            List<ExecutionEvent> events) {

        int rows = grid.getRows();
        int cols = grid.getCols();

        Cell start = grid.getStart();
        Cell goal = grid.getGoal();

        boolean[][] visited = new boolean[rows][cols];
        Cell[][] parent = new Cell[rows][cols];

        Deque<Cell> stack = new ArrayDeque<>();

        int step = 0;

        if (events != null) {
            events.add(new ExecutionEvent(
                    step++, "EXECUTION_STARTED",
                    start.getRow(), start.getCol(),
                    "DFS execution started"
            ));
        }

        stack.push(start);
        visited[start.getRow()][start.getCol()] = true;

        int[][] directions = {
                {-1, 0},
                {0, 1},
                {1, 0},
                {0, -1}
        };

        boolean found = false;

        while (!stack.isEmpty()) {

            Cell current = stack.pop();

            if (events != null) {
                events.add(new ExecutionEvent(
                        step++, "NODE_VISITED",
                        current.getRow(), current.getCol(),
                        "Node visited by DFS"
                ));
            }

            if (current.getRow() == goal.getRow()
                    && current.getCol() == goal.getCol()) {
                found = true;
                break;
            }

            for (int[] direction : directions) {

                int newRow = current.getRow() + direction[0];
                int newCol = current.getCol() + direction[1];

                if (newRow < 0 || newRow >= rows
                        || newCol < 0 || newCol >= cols) {
                    continue;
                }

                if (visited[newRow][newCol]
                        || grid.isWall(newRow, newCol)) {
                    continue;
                }

                visited[newRow][newCol] = true;

                Cell next = new Cell(newRow, newCol);
                parent[newRow][newCol] = current;

                stack.push(next);

                if (events != null) {
                    events.add(new ExecutionEvent(
                            step++, "NODE_DISCOVERED",
                            newRow, newCol,
                            "Node discovered by DFS"
                    ));
                }
            }
        }

        List<Cell> path = new ArrayList<>();

        if (found) {

            Cell current = goal;

            while (current != null) {
                path.add(current);
                current = parent[current.getRow()][current.getCol()];
            }

            Collections.reverse(path);

            if (events != null) {
                for (Cell cell : path) {
                    events.add(new ExecutionEvent(
                            step++, "BACKTRACKED",
                            cell.getRow(), cell.getCol(),
                            "Reconstructing DFS path"
                    ));
                }

                events.add(new ExecutionEvent(
                        step++, "PATH_FOUND",
                        goal.getRow(), goal.getCol(),
                        "DFS path found"
                ));
            }

        } else if (events != null) {

            events.add(new ExecutionEvent(
                    step++, "NO_PATH_FOUND",
                    goal.getRow(), goal.getCol(),
                    "No path exists"
            ));
        }

        if (events != null) {
            events.add(new ExecutionEvent(
                    step, "EXECUTION_COMPLETED",
                    goal.getRow(), goal.getCol(),
                    "DFS execution completed"
            ));
        }

        return path;
    }
}
