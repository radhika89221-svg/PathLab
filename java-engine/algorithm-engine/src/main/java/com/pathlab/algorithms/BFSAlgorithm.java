package com.pathlab.algorithms;

import com.pathlab.model.Cell;
import com.pathlab.model.ExecutionEvent;
import com.pathlab.model.Grid;

import java.util.*;

public class BFSAlgorithm implements PathfindingAlgorithm {

    @Override
    public String getName() {
        return "Breadth First Search";
    }

    @Override
    public List<Cell> execute(Grid grid) {

        int rows = grid.getRows();
        int cols = grid.getCols();

        boolean[][] visited = new boolean[rows][cols];
        Cell[][] parent = new Cell[rows][cols];

        Queue<Cell> queue = new LinkedList<>();

        Cell start = grid.getStart();
        Cell goal = grid.getGoal();

        queue.add(start);
        visited[start.getRow()][start.getCol()] = true;

        int[][] directions = {
            {-1, 0},
            {1, 0},
            {0, -1},
            {0, 1}
        };

        while (!queue.isEmpty()) {

            Cell current = queue.poll();

            int r = current.getRow();
            int c = current.getCol();

            if (r == goal.getRow() && c == goal.getCol()) {
                return reconstructPath(parent, start, goal);
            }

            for (int[] direction : directions) {

                int newRow = r + direction[0];
                int newCol = c + direction[1];

                if (newRow >= 0 && newRow < rows &&
                    newCol >= 0 && newCol < cols &&
                    !visited[newRow][newCol] &&
                    !grid.isWall(newRow, newCol)) {

                    visited[newRow][newCol] = true;

                    Cell neighbour = new Cell(newRow, newCol);

                    parent[newRow][newCol] = current;

                    queue.add(neighbour);
                }
            }
        }

        return new ArrayList<>();
    }

    private List<Cell> reconstructPath(
            Cell[][] parent, Cell start, Cell goal) {

        List<Cell> path = new ArrayList<>();

        Cell current = goal;

        while (current != null) {
            path.add(current);

            if (current.getRow() == start.getRow() &&
                current.getCol() == start.getCol()) {
                break;
            }

            current = parent[current.getRow()][current.getCol()];
        }

        
        Collections.reverse(path);

        if (path.isEmpty() ||
            path.get(0).getRow() != start.getRow() ||
            path.get(0).getCol() != start.getCol()) {
            return new ArrayList<>();
        }

        return path;
    }

public List<ExecutionEvent> executeWithEvents(Grid grid) {

    List<ExecutionEvent> events = new ArrayList<>();

    int rows = grid.getRows();
    int cols = grid.getCols();

    boolean[][] visited = new boolean[rows][cols];
    Cell[][] parent = new Cell[rows][cols];

    Queue<Cell> queue = new LinkedList<>();

    Cell start = grid.getStart();
    Cell goal = grid.getGoal();

    int step = 0;

    events.add(new ExecutionEvent(
        step++, "EXECUTION_STARTED",
        start.getRow(), start.getCol(),
        "BFS execution started"
    ));

    queue.add(start);
    visited[start.getRow()][start.getCol()] = true;

    events.add(new ExecutionEvent(
        step++, "NODE_DISCOVERED",
        start.getRow(), start.getCol(),
        "Starting node discovered"
    ));

    int[][] directions = {
        {-1, 0}, {1, 0}, {0, -1}, {0, 1}
    };

    while (!queue.isEmpty()) {

        Cell current = queue.poll();

        int r = current.getRow();
        int c = current.getCol();

        events.add(new ExecutionEvent(
            step++, "NODE_VISITED", r, c,
            "Visiting cell (" + r + ", " + c + ")"
        ));

        if (r == goal.getRow() && c == goal.getCol()) {

            List<Cell> path = reconstructPath(parent, start, goal);

            for (Cell cell : path) {
                events.add(new ExecutionEvent(
                    step++, "BACKTRACKED",
                    cell.getRow(), cell.getCol(),
                    "Path cell identified"
                ));
            }

            events.add(new ExecutionEvent(
                step++, "PATH_FOUND",
                r, c, "Shortest path found"
            ));

            events.add(new ExecutionEvent(
                step, "EXECUTION_COMPLETED",
                r, c, "BFS completed successfully"
            ));

            return events;
        }

        for (int[] direction : directions) {

            int newRow = r + direction[0];
            int newCol = c + direction[1];

            if (newRow >= 0 && newRow < rows &&
                newCol >= 0 && newCol < cols &&
                !visited[newRow][newCol] &&
                !grid.isWall(newRow, newCol)) {

                visited[newRow][newCol] = true;

                Cell neighbour = new Cell(newRow, newCol);

                parent[newRow][newCol] = current;
                queue.add(neighbour);

                events.add(new ExecutionEvent(
                    step++, "NODE_DISCOVERED",
                    newRow, newCol,
                    "New cell discovered"
                ));
            }
        }
    }

    events.add(new ExecutionEvent(
        step++, "NO_PATH_FOUND",
        goal.getRow(), goal.getCol(),
        "No path exists"
    ));

    events.add(new ExecutionEvent(
        step, "EXECUTION_COMPLETED",
        goal.getRow(), goal.getCol(),
        "BFS execution completed"
    ));

    return events;
}

}