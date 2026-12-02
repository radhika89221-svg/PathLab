
package com.pathlab.dto;

public class SimulationMetricsDto {

    private int nodesExplored;
    private int frontierPeakSize;
    private int pathLength;
    private double totalCost;
    private double executionTimeMs;
    private int totalSteps;
    private String memoryEstimateLabel;

    public SimulationMetricsDto() {
    }

    public SimulationMetricsDto(
            int nodesExplored,
            int frontierPeakSize,
            int pathLength,
            double totalCost,
            double executionTimeMs,
            int totalSteps,
            String memoryEstimateLabel) {

        this.nodesExplored = nodesExplored;
        this.frontierPeakSize = frontierPeakSize;
        this.pathLength = pathLength;
        this.totalCost = totalCost;
        this.executionTimeMs = executionTimeMs;
        this.totalSteps = totalSteps;
        this.memoryEstimateLabel = memoryEstimateLabel;
    }

    public int getNodesExplored() {
        return nodesExplored;
    }

    public void setNodesExplored(int nodesExplored) {
        this.nodesExplored = nodesExplored;
    }

    public int getFrontierPeakSize() {
        return frontierPeakSize;
    }

    public void setFrontierPeakSize(int frontierPeakSize) {
        this.frontierPeakSize = frontierPeakSize;
    }

    public int getPathLength() {
        return pathLength;
    }

    public void setPathLength(int pathLength) {
        this.pathLength = pathLength;
    }

    public double getTotalCost() {
        return totalCost;
    }

    public void setTotalCost(double totalCost) {
        this.totalCost = totalCost;
    }

    public double getExecutionTimeMs() {
        return executionTimeMs;
    }

    public void setExecutionTimeMs(double executionTimeMs) {
        this.executionTimeMs = executionTimeMs;
    }

    public int getTotalSteps() {
        return totalSteps;
    }

    public void setTotalSteps(int totalSteps) {
        this.totalSteps = totalSteps;
    }

    public String getMemoryEstimateLabel() {
        return memoryEstimateLabel;
    }

    public void setMemoryEstimateLabel(String memoryEstimateLabel) {
        this.memoryEstimateLabel = memoryEstimateLabel;
    }
}