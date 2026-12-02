
package com.pathlab.dto;

import java.util.ArrayList;
import java.util.List;

public class BFSRequest {

    private String requestId;
    private String algorithmId;
    private GridDto grid;
    private AlgorithmConfigDto algorithmConfig;

    public String getRequestId() {
        return requestId;
    }

    public void setRequestId(String requestId) {
        this.requestId = requestId;
    }

    public String getAlgorithmId() {
        return algorithmId;
    }

    public void setAlgorithmId(String algorithmId) {
        this.algorithmId = algorithmId;
    }

    public GridDto getGrid() {
        return grid;
    }

    public void setGrid(GridDto grid) {
        this.grid = grid;
    }

    public AlgorithmConfigDto getAlgorithmConfig() {
        return algorithmConfig;
    }

    public void setAlgorithmConfig(AlgorithmConfigDto algorithmConfig) {
        this.algorithmConfig = algorithmConfig;
    }

    public static class GridDto {

        private int rows;
        private int cols;
        private CoordinateDto start;
        private CoordinateDto goal;

        private List<CoordinateDto> walls = new ArrayList<>();
        private List<WeightDto> weights = new ArrayList<>();
        private MovementRulesDto movementRules = new MovementRulesDto();

        public int getRows() { return rows; }
        public void setRows(int rows) { this.rows = rows; }

        public int getCols() { return cols; }
        public void setCols(int cols) { this.cols = cols; }

        public CoordinateDto getStart() { return start; }
        public void setStart(CoordinateDto start) { this.start = start; }

        public CoordinateDto getGoal() { return goal; }
        public void setGoal(CoordinateDto goal) { this.goal = goal; }

        public List<CoordinateDto> getWalls() { return walls; }
        public void setWalls(List<CoordinateDto> walls) {
            this.walls = walls;
        }

        public List<WeightDto> getWeights() { return weights; }
        public void setWeights(List<WeightDto> weights) {
            this.weights = weights;
        }

        public MovementRulesDto getMovementRules() {
            return movementRules;
        }

        public void setMovementRules(MovementRulesDto movementRules) {
            this.movementRules = movementRules;
        }
    }

    public static class CoordinateDto {

        private int row;
        private int col;

        public CoordinateDto() {}

        public CoordinateDto(int row, int col) {
            this.row = row;
            this.col = col;
        }

        public int getRow() { return row; }
        public void setRow(int row) { this.row = row; }

        public int getCol() { return col; }
        public void setCol(int col) { this.col = col; }
    }

    public static class WeightDto {

        private int row;
        private int col;
        private double weight;

        public int getRow() { return row; }
        public void setRow(int row) { this.row = row; }

        public int getCol() { return col; }
        public void setCol(int col) { this.col = col; }

        public double getWeight() { return weight; }
        public void setWeight(double weight) {
            this.weight = weight;
        }
    }

    public static class MovementRulesDto {

        private boolean allowDiagonal;
        private boolean preventCornerCutting = true;
        private boolean useWeights;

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
    }

    public static class AlgorithmConfigDto {

        private String heuristic = "manhattan";
        private Integer maxDepth;
        private boolean allowNegativeWeights;
        private String stepGranularity = "node";

        public String getHeuristic() { return heuristic; }
        public void setHeuristic(String heuristic) {
            this.heuristic = heuristic;
        }

        public Integer getMaxDepth() { return maxDepth; }
        public void setMaxDepth(Integer maxDepth) {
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
            this.stepGranularity = stepGranularity;
        }
    }
}