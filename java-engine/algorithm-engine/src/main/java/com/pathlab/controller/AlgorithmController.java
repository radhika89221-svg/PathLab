
package com.pathlab.controller;

import com.pathlab.algorithms.AlgorithmRegistry;
import com.pathlab.algorithms.PathfindingAlgorithm;
import com.pathlab.dto.BFSRequest;
import com.pathlab.dto.BFSRequest.AlgorithmConfigDto;
import com.pathlab.dto.BFSRequest.CoordinateDto;
import com.pathlab.dto.BFSRequest.GridDto;
import com.pathlab.dto.BFSRequest.WeightDto;
import com.pathlab.dto.ExecutionEventDto;
import com.pathlab.dto.GridCoordinateDto;
import com.pathlab.dto.SimulationMetricsDto;
import com.pathlab.dto.SimulationResultDto;
import com.pathlab.model.Cell;
import com.pathlab.model.ExecutionEvent;
import com.pathlab.model.Grid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class AlgorithmController {

    private final AlgorithmRegistry algorithmRegistry =
            new AlgorithmRegistry();

    @PostMapping("/simulations/run")
    public ResponseEntity<?> runSimulation(
            @RequestBody BFSRequest request) {

        try {

            if (request == null || request.getGrid() == null) {
                return ResponseEntity.badRequest()
                        .body("Grid configuration is required");
            }

            String algorithmId = request.getAlgorithmId();

            if (algorithmId == null || algorithmId.isBlank()) {
                algorithmId = "bfs";
            }

            if (!algorithmRegistry.isSupported(algorithmId)) {
                return ResponseEntity.badRequest()
                        .body("Unsupported algorithm: " + algorithmId);
            }

            GridDto gridDto = request.getGrid();

            if (gridDto.getRows() <= 0 || gridDto.getCols() <= 0
                    || gridDto.getStart() == null
                    || gridDto.getGoal() == null) {
                return ResponseEntity.badRequest()
                        .body("Invalid grid dimensions, start or goal");
            }

            CoordinateDto startDto = gridDto.getStart();
            CoordinateDto goalDto = gridDto.getGoal();

            if (!isInsideGrid(startDto, gridDto)
                    || !isInsideGrid(goalDto, gridDto)) {
                return ResponseEntity.badRequest()
                        .body("Start and goal must be inside the grid");
            }

            Cell start = new Cell(
                    startDto.getRow(), startDto.getCol()
            );

            Cell goal = new Cell(
                    goalDto.getRow(), goalDto.getCol()
            );

            Grid grid = new Grid(
                    gridDto.getRows(),
                    gridDto.getCols(),
                    start,
                    goal
            );

            // Walls
            if (gridDto.getWalls() != null) {
                for (CoordinateDto wall : gridDto.getWalls()) {
                    if (wall != null && isInsideGrid(wall, gridDto)) {
                        grid.addWall(new Cell(
                                wall.getRow(), wall.getCol()
                        ));
                    }
                }
            }

            // Movement configuration
            if (gridDto.getMovementRules() != null) {
                grid.setAllowDiagonal(
                        gridDto.getMovementRules().isAllowDiagonal()
                );

                grid.setPreventCornerCutting(
                        gridDto.getMovementRules()
                                .isPreventCornerCutting()
                );

                grid.setUseWeights(
                        gridDto.getMovementRules().isUseWeights()
                );
            }

            // Cell weights
            if (gridDto.getWeights() != null) {
                for (WeightDto weight : gridDto.getWeights()) {
                    if (weight != null
                            && weight.getRow() >= 0
                            && weight.getRow() < grid.getRows()
                            && weight.getCol() >= 0
                            && weight.getCol() < grid.getCols()) {

                        grid.setWeight(
                                weight.getRow(),
                                weight.getCol(),
                                weight.getWeight()
                        );
                    }
                }
            }

            // Algorithm configuration
            AlgorithmConfigDto config =
                    request.getAlgorithmConfig();

            if (config != null) {
                grid.setHeuristic(config.getHeuristic());

                if (config.getMaxDepth() != null) {
                    grid.setMaxDepth(config.getMaxDepth());
                }

                grid.setAllowNegativeWeights(
                        config.isAllowNegativeWeights()
                );

                grid.setStepGranularity(
                        config.getStepGranularity()
                );
            }

            PathfindingAlgorithm algorithm =
                    algorithmRegistry.getAlgorithm(algorithmId);

            long startTime = System.nanoTime();

            List<ExecutionEvent> rawEvents =
                    algorithm.executeWithEvents(grid);

            List<Cell> path = algorithm.execute(grid);

            long executionTime =
                    (System.nanoTime() - startTime) / 1_000_000;

            // Convert events
            List<ExecutionEventDto> events = new ArrayList<>();

            for (ExecutionEvent event : rawEvents) {

    ExecutionEventDto dto = new ExecutionEventDto(
            event.getStepIndex(),
            event.getType(),
            new GridCoordinateDto(
                    event.getRow(),
                    event.getCol()
            ),
            event.getMessage()
    );

    if (event.getRelatedNode() != null) {
        dto.setRelatedNode(new GridCoordinateDto(
                event.getRelatedNode().getRow(),
                event.getRelatedNode().getCol()
        ));
    }

    if (event.getPredecessor() != null) {
        dto.setPredecessor(new GridCoordinateDto(
                event.getPredecessor().getRow(),
                event.getPredecessor().getCol()
        ));
    }

    dto.setDistance(event.getDistance());
    dto.setFrontierSide(event.getFrontierSide());
    dto.setPseudocodeLine(event.getPseudocodeLine());
    dto.setMetadata(event.getMetadata());

    if (event.getFrontierSnapshot() != null) {

        List<GridCoordinateDto> snapshot = new ArrayList<>();

        for (Cell cell : event.getFrontierSnapshot()) {
            snapshot.add(new GridCoordinateDto(
                    cell.getRow(),
                    cell.getCol()
            ));
        }

        dto.setFrontierSnapshot(snapshot);
    }

    events.add(dto);
}

            // Calculate metrics
            int nodesExplored = 0;

            for (ExecutionEvent event : rawEvents) {
                if ("NODE_VISITED".equals(event.getType())) {
                    nodesExplored++;
                }
            }

            int pathLength = path.size();

            double totalCost = 0;

            for (int i = 1; i < path.size(); i++) {
                totalCost +=
                        com.pathlab.algorithms.GridSearchSupport
                                .movementCost(
                                        grid,
                                        path.get(i - 1),
                                        path.get(i)
                                );
            }

            SimulationMetricsDto metrics =
                    new SimulationMetricsDto();

            metrics.setNodesExplored(nodesExplored);
            metrics.setFrontierPeakSize(0);
            metrics.setPathLength(pathLength);
            metrics.setTotalCost(totalCost);
            metrics.setExecutionTimeMs(executionTime);
            metrics.setTotalSteps(events.size());
            metrics.setMemoryEstimateLabel("Not measured");

            boolean pathFound = !path.isEmpty();

            SimulationResultDto result =
                    new SimulationResultDto(
                            UUID.randomUUID().toString(),
                            algorithmId,
                            pathFound ? "completed" : "no-path",
                            events,
                            convertPath(path),
                            metrics,
                            pathFound
                    );

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException exception) {

            return ResponseEntity.badRequest()
                    .body(exception.getMessage());

        } catch (Exception exception) {

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Simulation failed: " + exception.getMessage());
        }
    }

    private boolean isInsideGrid(
            CoordinateDto coordinate,
            GridDto grid) {

        return coordinate.getRow() >= 0
                && coordinate.getRow() < grid.getRows()
                && coordinate.getCol() >= 0
                && coordinate.getCol() < grid.getCols();
    }

    private List<GridCoordinateDto> convertPath(List<Cell> path) {

        List<GridCoordinateDto> result = new ArrayList<>();

        for (Cell cell : path) {
            result.add(new GridCoordinateDto(
                    cell.getRow(),
                    cell.getCol()
            ));
        }

        return result;
    }
}