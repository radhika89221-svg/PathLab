
package com.pathlab.dto;

import java.util.List;
import java.util.Map;

public class ExecutionEventDto {

    private int stepIndex;
    private String type;
    private GridCoordinateDto node;
    private GridCoordinateDto relatedNode;
    private GridCoordinateDto predecessor;
    private Double distance;
    private String frontierSide;
    private List<GridCoordinateDto> frontierSnapshot;
    private Integer pseudocodeLine;
    private String message;
    private Map<String, Object> metadata;

    public ExecutionEventDto() {
    }

    public ExecutionEventDto(
            int stepIndex,
            String type,
            GridCoordinateDto node,
            String message) {

        this.stepIndex = stepIndex;
        this.type = type;
        this.node = node;
        this.message = message;
    }

    public int getStepIndex() {
        return stepIndex;
    }

    public void setStepIndex(int stepIndex) {
        this.stepIndex = stepIndex;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public GridCoordinateDto getNode() {
        return node;
    }

    public void setNode(GridCoordinateDto node) {
        this.node = node;
    }

    public GridCoordinateDto getRelatedNode() {
        return relatedNode;
    }

    public void setRelatedNode(GridCoordinateDto relatedNode) {
        this.relatedNode = relatedNode;
    }

    public GridCoordinateDto getPredecessor() {
        return predecessor;
    }

    public void setPredecessor(GridCoordinateDto predecessor) {
        this.predecessor = predecessor;
    }

    public Double getDistance() {
        return distance;
    }

    public void setDistance(Double distance) {
        this.distance = distance;
    }

    public String getFrontierSide() {
        return frontierSide;
    }

    public void setFrontierSide(String frontierSide) {
        this.frontierSide = frontierSide;
    }

    public List<GridCoordinateDto> getFrontierSnapshot() {
        return frontierSnapshot;
    }

    public void setFrontierSnapshot(
            List<GridCoordinateDto> frontierSnapshot) {
        this.frontierSnapshot = frontierSnapshot;
    }

    public Integer getPseudocodeLine() {
        return pseudocodeLine;
    }

    public void setPseudocodeLine(Integer pseudocodeLine) {
        this.pseudocodeLine = pseudocodeLine;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public Map<String, Object> getMetadata() {
        return metadata;
    }

    public void setMetadata(Map<String, Object> metadata) {
        this.metadata = metadata;
    }
}