
package com.pathlab.model;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class Grid {

    private int rows;
    private int cols;

    private Cell start;
    private Cell goal;

    private List<Cell> walls = new ArrayList<>();
    private Map<String, Double> weights = new HashMap<>();

    private boolean allowDiagonal = false;
    private boolean preventCornerCutting = true;
    private boolean useWeights = false;

    private String heuristic = "manhattan";
    private int maxDepth = -1;
    private boolean allowNegativeWeights = false;
    private String stepGranularity = "node";

    public Grid(int rows, int cols) {
        this(rows, cols, new Cell(0, 0),
                new Cell(rows - 1, cols - 1));
    }

    public Grid(int rows, int cols, Cell start, Cell goal) {
        this.rows = rows;
        this.cols = cols;
        this.start = start;
        this.goal = goal;
    }

    public int getRows() {
        return rows;
    }

    public int getCols() {
        return cols;
    }

    public Cell getStart() {
        return start;
    }

    public void setStart(Cell start) {
        this.start = start;
    }

    public Cell getGoal() {
        return goal;
    }

    public void setGoal(Cell goal) {
        this.goal = goal;
    }

    public List<Cell> getWalls() {
        return walls;
    }

    public void addWall(Cell cell) {
        if (cell != null) {
            walls.add(cell);
        }
    }

    public boolean isWall(int row, int col) {
        for (Cell wall : walls) {
            if (wall.getRow() == row && wall.getCol() == col) {
                return true;
            }
        }
        return false;
    }

    public void setWeight(int row, int col, double weight) {
        weights.put(row + "," + col, weight);
    }

    public double getWeight(int row, int col) {
        if (!useWeights) {
            return 1.0;
        }

        return weights.getOrDefault(row + "," + col, 1.0);
    }

    public boolean isAllowDiagonal() {
        return allowDiagonal;
    }

    public void setAllowDiagonal(boolean allowDiagonal) {
        this.allowDiagonal = allowDiagonal;
    }

    public boolean isPreventCornerCutting() {
        return preventCornerCutting;
    }

    public void setPreventCornerCutting(boolean preventCornerCutting) {
        this.preventCornerCutting = preventCornerCutting;
    }

    public boolean isUseWeights() {
        return useWeights;
    }

    public void setUseWeights(boolean useWeights) {
        this.useWeights = useWeights;
    }

    public String getHeuristic() {
        return heuristic;
    }

    public void setHeuristic(String heuristic) {
        if (heuristic != null) {
            this.heuristic = heuristic;
        }
    }

    public int getMaxDepth() {
        return maxDepth;
    }

    public void setMaxDepth(int maxDepth) {
        this.maxDepth = maxDepth;
    }

    public boolean isAllowNegativeWeights() {
        return allowNegativeWeights;
    }

    public void setAllowNegativeWeights(boolean allowNegativeWeights) {
        this.allowNegativeWeights = allowNegativeWeights;
    }

    public String getStepGranularity() {
        return stepGranularity;
    }

    public void setStepGranularity(String stepGranularity) {
        if (stepGranularity != null) {
            this.stepGranularity = stepGranularity;
        }
    }
}
