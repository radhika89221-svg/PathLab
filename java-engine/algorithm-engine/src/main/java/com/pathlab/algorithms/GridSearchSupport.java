
package com.pathlab.algorithms;

import com.pathlab.model.Cell;
import com.pathlab.model.Grid;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

public final class GridSearchSupport {

    private static final int[][] DIRECTIONS = {
        {-1, 0}, {1, 0}, {0, -1}, {0, 1},
        {-1, -1}, {-1, 1}, {1, -1}, {1, 1}
    };

    private GridSearchSupport() {
    }

    public static List<Cell> getNeighbors(Grid grid, Cell current) {

        List<Cell> neighbors = new ArrayList<>();

        int directionCount = grid.isAllowDiagonal() ? 8 : 4;

        for (int i = 0; i < directionCount; i++) {

            int dr = DIRECTIONS[i][0];
            int dc = DIRECTIONS[i][1];

            int row = current.getRow() + dr;
            int col = current.getCol() + dc;

            if (row < 0 || row >= grid.getRows()
                    || col < 0 || col >= grid.getCols()) {
                continue;
            }

            if (grid.isWall(row, col)) {
                continue;
            }

            // Prevent diagonal movement through blocked corners.
            if (dr != 0 && dc != 0
                    && grid.isPreventCornerCutting()) {

                if (grid.isWall(current.getRow() + dr,
                                current.getCol())
                        || grid.isWall(current.getRow(),
                                       current.getCol() + dc)) {
                    continue;
                }
            }

            neighbors.add(new Cell(row, col));
        }

        return neighbors;
    }

    public static String key(Cell cell) {
        return cell.getRow() + "," + cell.getCol();
    }

    public static List<Cell> reconstructPath(
            Map<String, Cell> predecessors,
            Cell start,
            Cell goal) {

        List<Cell> path = new ArrayList<>();
        Cell current = goal;

        while (current != null) {

            path.add(current);

            if (key(current).equals(key(start))) {
                break;
            }

            current = predecessors.get(key(current));
        }

        if (path.isEmpty()
                || !key(path.get(path.size() - 1)).equals(key(start))) {
            return new ArrayList<>();
        }

        Collections.reverse(path);
        return path;
    }

    public static double movementCost(
            Grid grid,
            Cell from,
            Cell to) {

        boolean diagonal =
                from.getRow() != to.getRow()
                && from.getCol() != to.getCol();

        double distance = diagonal ? Math.sqrt(2) : 1.0;

        return distance * grid.getWeight(
                to.getRow(), to.getCol()
        );
    }

    public static double manhattan(Cell a, Cell b) {

        return Math.abs(a.getRow() - b.getRow())
                + Math.abs(a.getCol() - b.getCol());
    }

    public static double euclidean(Cell a, Cell b) {

        int dx = a.getRow() - b.getRow();
        int dy = a.getCol() - b.getCol();

        return Math.sqrt(dx * dx + dy * dy);
    }

    public static double heuristic(
            Cell current,
            Cell goal,
            String heuristicType) {

        if (heuristicType == null) {
            return manhattan(current, goal);
        }

        switch (heuristicType.toLowerCase()) {

            case "euclidean":
                return euclidean(current, goal);

            case "octile":
                int dx = Math.abs(current.getRow() - goal.getRow());
                int dy = Math.abs(current.getCol() - goal.getCol());

                return Math.max(dx, dy)
                        + (Math.sqrt(2) - 1) * Math.min(dx, dy);

            case "manhattan":
            default:
                return manhattan(current, goal);
        }
    }

    public static boolean sameCell(Cell a, Cell b) {
        return a != null && b != null
                && a.getRow() == b.getRow()
                && a.getCol() == b.getCol();
    }
}