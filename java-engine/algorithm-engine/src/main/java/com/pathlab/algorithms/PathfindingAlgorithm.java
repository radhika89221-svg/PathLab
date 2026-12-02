
package com.pathlab.algorithms;

import com.pathlab.model.Cell;
import com.pathlab.model.ExecutionEvent;
import com.pathlab.model.Grid;

import java.util.List;

public interface PathfindingAlgorithm {

    String getName();

    List<Cell> execute(Grid grid);

    List<ExecutionEvent> executeWithEvents(Grid grid);
}
