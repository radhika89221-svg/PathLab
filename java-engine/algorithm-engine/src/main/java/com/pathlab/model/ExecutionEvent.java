
package com.pathlab.model;

import java.util.List;
import java.util.Map;

public class ExecutionEvent {

    private int stepIndex;
    private String type;
    private int row;
    private int col;
    private String message;

    private Cell relatedNode;
    private Cell predecessor;
    private Double distance;
    private String frontierSide;
    private List<Cell> frontierSnapshot;
    private Integer pseudocodeLine;
    private Map<String, Object> metadata;

    public ExecutionEvent(
            int stepIndex,
            String type,
            int row,
            int col,
            String message) {

        this.stepIndex = stepIndex;
        this.type = type;
        this.row = row;
        this.col = col;
        this.message = message;
    }

    public int getStepIndex() {
        return stepIndex;
    }

    public String getType() {
        return type;
    }

    public int getRow() {
        return row;
    }

    public int getCol() {
        return col;
    }

    public String getMessage() {
        return message;
    }

    public Cell getRelatedNode() {
        return relatedNode;
    }

    public void setRelatedNode(Cell relatedNode) {
        this.relatedNode = relatedNode;
    }

    public Cell getPredecessor() {
        return predecessor;
    }

    public void setPredecessor(Cell predecessor) {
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

    public List<Cell> getFrontierSnapshot() {
        return frontierSnapshot;
    }

    public void setFrontierSnapshot(List<Cell> frontierSnapshot) {
        this.frontierSnapshot = frontierSnapshot;
    }

    public Integer getPseudocodeLine() {
        return pseudocodeLine;
    }

    public void setPseudocodeLine(Integer pseudocodeLine) {
        this.pseudocodeLine = pseudocodeLine;
    }

    public Map<String, Object> getMetadata() {
        return metadata;
    }

    public void setMetadata(Map<String, Object> metadata) {
        this.metadata = metadata;
    }
}