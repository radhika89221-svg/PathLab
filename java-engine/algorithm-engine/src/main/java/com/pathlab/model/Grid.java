package com.pathlab.model;

import java.util.ArrayList;
import java.util.List;

public class Grid {

    private int rows;
    private int cols;

    private Cell start;
    private Cell goal;

    private List<Cell> walls = new ArrayList<>();

    public Grid(int rows, int cols) {
        this.rows = rows;
        this.cols = cols;

        start = new Cell(0, 0);
        goal = new Cell(rows - 1, cols - 1);
    }

    public void addWall(Cell cell) {
        walls.add(cell);
    }

    public boolean isWall(int row, int col) {
        for (Cell wall : walls) {
            if (wall.getRow() == row && wall.getCol() == col) {
                return true;
            }
        }
        return false;
    }

    public Cell getStart() {
        return start;
    }

    public Cell getGoal() {
        return goal;
    }

    public int getRows() {
        return rows;
    }

    public int getCols() {
        return cols;
    }
}