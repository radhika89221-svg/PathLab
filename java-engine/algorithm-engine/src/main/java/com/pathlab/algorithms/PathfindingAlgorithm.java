package com.pathlab.algorithms;

import com.pathlab.model.Grid;
import com.pathlab.model.Cell;
import java.util.List;

public interface PathfindingAlgorithm {

    String getName();

    List<Cell> execute(Grid grid);
}