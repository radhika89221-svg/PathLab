
package com.pathlab.dto;

import java.util.List;

public class SimulationResultDto {

    private String runId;
    private String algorithmId;
    private String status;

    private List<ExecutionEventDto> events;
    private List<GridCoordinateDto> finalPath;

    private SimulationMetricsDto metrics;
    private boolean pathFound;

    public SimulationResultDto() {
    }

    public SimulationResultDto(
            String runId,
            String algorithmId,
            String status,
            List<ExecutionEventDto> events,
            List<GridCoordinateDto> finalPath,
            SimulationMetricsDto metrics,
            boolean pathFound) {

        this.runId = runId;
        this.algorithmId = algorithmId;
        this.status = status;
        this.events = events;
        this.finalPath = finalPath;
        this.metrics = metrics;
        this.pathFound = pathFound;
    }

    public String getRunId() {
        return runId;
    }

    public void setRunId(String runId) {
        this.runId = runId;
    }

    public String getAlgorithmId() {
        return algorithmId;
    }

    public void setAlgorithmId(String algorithmId) {
        this.algorithmId = algorithmId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public List<ExecutionEventDto> getEvents() {
        return events;
    }

    public void setEvents(List<ExecutionEventDto> events) {
        this.events = events;
    }

    public List<GridCoordinateDto> getFinalPath() {
        return finalPath;
    }

    public void setFinalPath(List<GridCoordinateDto> finalPath) {
        this.finalPath = finalPath;
    }

    public SimulationMetricsDto getMetrics() {
        return metrics;
    }

    public void setMetrics(SimulationMetricsDto metrics) {
        this.metrics = metrics;
    }

    public boolean isPathFound() {
        return pathFound;
    }

    public void setPathFound(boolean pathFound) {
        this.pathFound = pathFound;
    }
}